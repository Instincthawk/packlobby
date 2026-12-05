// Firebase storage adapter for Packlobby.
// Gives the app the same small db API it already uses (doc/collection, set/update/delete, onSnapshot)
// and turns the top-level "trips" collection into "only the trips this person joined".
import { initializeApp } from "firebase/app";
import { getAuth, initializeAuth, inMemoryPersistence, updateCurrentUser, signInAnonymously, GoogleAuthProvider, EmailAuthProvider, linkWithPopup, linkWithCredential, signInWithCredential, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, updateProfile, deleteUser, reauthenticateWithPopup, reauthenticateWithCredential } from "firebase/auth";
import { getFirestore, doc, collection, setDoc, updateDoc, deleteDoc, onSnapshot, getDoc, getDocs, query, where } from "firebase/firestore";

function last(p) { return p.split("/").pop(); }
function segs(p) { return p.split("/").filter(Boolean); }

export async function start(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const fs = getFirestore(app);

  // Wait until Firebase has restored any saved sign-in, and only then fall back to a guest account.
  // (Signing in anonymously first would replace a real account that is still being restored.)
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
  const uid = auth.currentUser.uid;

  function indexRef(tripId) { return doc(fs, "users/" + uid + "/trips/" + tripId); }

  function watchTrips(next, err) {
    var unsubs = {}, cache = {}, pending = {}, loaded = false;
    function emit() {
      if (!loaded || Object.keys(pending).length) return;
      var docs = Object.keys(cache).filter(function (k) { return cache[k]; }).map(function (k) {
        return { id: k, exists: true, data: function () { return JSON.parse(JSON.stringify(cache[k])); } };
      });
      next({ docs: docs, size: docs.length, empty: !docs.length });
    }
    var unIdx = onSnapshot(collection(fs, "users/" + uid + "/trips"), function (snap) {
      var ids = snap.docs.map(function (d) { return d.id; });
      loaded = true;
      ids.forEach(function (id) {
        if (unsubs[id]) return;
        pending[id] = true;
        unsubs[id] = onSnapshot(doc(fs, "trips/" + id), function (s) {
          delete pending[id];
          if (s.exists()) cache[id] = s.data();
          else { cache[id] = null; deleteDoc(indexRef(id)).catch(function () {}); }
          emit();
        }, function () { delete pending[id]; cache[id] = null; emit(); });
      });
      Object.keys(unsubs).forEach(function (id) {
        if (ids.indexOf(id) === -1) { unsubs[id](); delete unsubs[id]; delete cache[id]; delete pending[id]; }
      });
      emit();
    }, err);
    return function () { unIdx(); Object.keys(unsubs).forEach(function (k) { unsubs[k](); }); };
  }

  function docRef(path) {
    var isTrip = segs(path).length === 2 && segs(path)[0] === "trips";
    var r = doc(fs, path);
    return {
      id: last(path), path: path,
      set: function (d) {
        return setDoc(r, d).then(function () {
          if (isTrip) return setDoc(indexRef(last(path)), { joinedAt: Date.now() }, { merge: true });
        });
      },
      update: function (d) { return updateDoc(r, d); },
      delete: function () {
        return deleteDoc(r).then(function () { if (isTrip) return deleteDoc(indexRef(last(path))).catch(function () {}); });
      },
      onSnapshot: function (next, err) { return onSnapshot(r, function (s) { next({ id: s.id, exists: s.exists(), data: function () { return s.data(); } }); }, err); },
      collection: function (c) { return colRef(path + "/" + c); }
    };
  }
  function colRef(path) {
    return {
      path: path,
      doc: function (id) {
        if (id) return docRef(path + "/" + id);
        return docRef(path + "/" + doc(collection(fs, path)).id);
      },
      onSnapshot: function (next, err) {
        if (path === "trips") return watchTrips(next, err);
        return onSnapshot(collection(fs, path), next, err);
      }
    };
  }

  async function join(tripId) {
    if (!/^[A-Za-z0-9]{10,40}$/.test(tripId)) throw new Error("bad id");
    var s = await getDoc(doc(fs, "trips/" + tripId));
    if (!s.exists()) throw new Error("no such trip");
    await setDoc(indexRef(tripId), { joinedAt: Date.now() }, { merge: true });
    return tripId;
  }


  // ---- account deletion ----
  var SUBS = ["members", "items", "expenses", "notes", "reminders", "itinerary"];
  async function colDocs(path, field) {
    var c = collection(fs, path);
    var snap = await getDocs(field ? query(c, where(field[0], "==", field[1])) : c);
    return snap.docs.map(function (d) { return d.id; });
  }
  // Owner deletes a whole trip: every sub-document first, the trip document last (the rules need it to prove ownership).
  async function purgeTrip(id) {
    for (var i = 0; i < SUBS.length; i++) {
      var ids = await colDocs("trips/" + id + "/" + SUBS[i]);
      await Promise.all(ids.map(function (k) { return deleteDoc(doc(fs, "trips/" + id + "/" + SUBS[i] + "/" + k)); }));
    }
    await deleteDoc(doc(fs, "trips/" + id));
  }
  // Leave a trip the group keeps using: free my items, remove my notes and reminders, then my member entry.
  // Expenses stay, so the group's totals still add up.
  async function leaveTrip(id) {
    var base = "trips/" + id + "/";
    var mine = await colDocs(base + "items", ["assignee", uid]);
    await Promise.all(mine.map(function (k) { return updateDoc(doc(fs, base + "items/" + k), { assignee: null, status: null, from: null, packed: false, packedQty: 0 }); }));
    var notes = await colDocs(base + "notes", ["by", uid]);
    await Promise.all(notes.map(function (k) { return deleteDoc(doc(fs, base + "notes/" + k)); }));
    var rems = await colDocs(base + "reminders", ["by", uid]);
    await Promise.all(rems.map(function (k) { return deleteDoc(doc(fs, base + "reminders/" + k)); }));
    await deleteDoc(doc(fs, base + "members/" + uid));
  }

  // ---- accounts: guest (anonymous) -> Google or email/password ----
  function cu() { return auth.currentUser; }
  function info() {
    var u = cu();
    if (!u || u.isAnonymous) return { guest: true, email: "", name: "" };
    var g = (u.providerData || []).some(function (p) { return p && p.providerId === "google.com"; });
    return { guest: false, email: u.email || "", name: u.displayName || "", provider: g ? "google" : "password" };
  }
  function reloadSoon() { setTimeout(function () { location.reload(); }, 50); }

  // ---- guest -> existing account: bring the guest's trips along ----
  // A guest cannot be signed back in once you switch away, so the account is signed in on a side
  // connection first (the guest stays signed in here), the trips are moved while both can write,
  // and only then does the account become the signed-in user. If anything fails, nothing switches,
  // and a retry skips whatever already moved.
  async function guestTripIds() {
    var u = cu();
    if (!u || !u.isAnonymous) return [];
    try { return await colDocs("users/" + uid + "/trips"); } catch (e) { return []; }
  }
  var sideN = 0;
  async function signInCarrying(signIn) {
    var ids = await guestTripIds();
    if (!ids.length) { await signIn(auth); return; }
    var app2 = initializeApp(config, "carry" + (++sideN) + "-" + Date.now());
    var auth2 = initializeAuth(app2, { persistence: inMemoryPersistence });
    await signIn(auth2);
    var u2 = auth2.currentUser;
    if (u2.uid !== uid) await moveTrips(ids, getFirestore(app2), u2.uid);
    if (!u2.displayName) {
      try { var gn = localStorage.getItem("packlobby_name_" + uid); if (gn && !localStorage.getItem("packlobby_name_" + u2.uid)) localStorage.setItem("packlobby_name_" + u2.uid, gn); } catch (e) {}
    }
    await updateCurrentUser(auth, u2);
  }
  async function moveTrips(ids, fs2, nu) {
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], base = "trips/" + id, t = await getDoc(doc(fs, base));
      if (!t.exists()) { await deleteDoc(indexRef(id)).catch(function () {}); continue; }
      // 1. the account joins the trip (keeps the guest's name and join date)
      var gm = await getDoc(doc(fs, base + "/members/" + uid));
      if (!(await getDoc(doc(fs2, base + "/members/" + nu))).exists()) {
        var m = { joinedAt: (gm.exists() && gm.data().joinedAt) || Date.now() };
        if (gm.exists() && gm.data().name) m.name = gm.data().name;
        await setDoc(doc(fs2, base + "/members/" + nu), m);
      }
      await setDoc(doc(fs2, "users/" + nu + "/trips/" + id), { joinedAt: Date.now() }, { merge: true });
      // 2. items the guest is bringing, asked for, or added
      var fields = ["assignee", "from", "by"];
      for (var f = 0; f < fields.length; f++) {
        var its = await colDocs(base + "/items", [fields[f], uid]);
        await Promise.all(its.map(function (k) { var ch = {}; ch[fields[f]] = nu; return updateDoc(doc(fs, base + "/items/" + k), ch); }));
      }
      // 3. expenses (before ownership moves: as owner the guest may also fix "paid by" on friends' expenses)
      var ex = await getDocs(collection(fs, base + "/expenses"));
      await Promise.all(ex.docs.map(function (d) {
        var v = d.data(), ch = {};
        if (v.paidBy === uid) ch.paidBy = nu;
        if (v.by === uid) ch.by = nu;
        return Object.keys(ch).length ? updateDoc(doc(fs, base + "/expenses/" + d.id), ch).catch(function () {}) : null;
      }));
      // 4. notes and reminders cannot be edited, so the account re-posts them and the guest's copies go
      var kinds = ["notes", "reminders"];
      for (var c = 0; c < kinds.length; c++) {
        var cs = await getDocs(query(collection(fs, base + "/" + kinds[c]), where("by", "==", uid)));
        for (var j = 0; j < cs.docs.length; j++) {
          var d = cs.docs[j], copy = doc(fs2, base + "/" + kinds[c] + "/" + d.id + "c");
          if (!(await getDoc(copy)).exists()) await setDoc(copy, Object.assign({}, d.data(), { by: nu }));
          await deleteDoc(doc(fs, base + "/" + kinds[c] + "/" + d.id));
        }
      }
      // 4b. Plan stops: a stop's author cannot be edited, so the account re-posts the guest's stops (any member
      // may delete the old ones); the day-count document is simply saved again by the account
      var ps = await getDocs(query(collection(fs, base + "/itinerary"), where("by", "==", uid)));
      for (var q = 0; q < ps.docs.length; q++) {
        var pd = ps.docs[q];
        if (pd.id === "_days") { await updateDoc(doc(fs2, base + "/itinerary/_days"), { by: nu }); continue; }
        var pcopy = doc(fs2, base + "/itinerary/" + pd.id + "c");
        if (!(await getDoc(pcopy)).exists()) await setDoc(pcopy, Object.assign({}, pd.data(), { by: nu }));
        await deleteDoc(doc(fs, base + "/itinerary/" + pd.id));
      }
      // 5. ownership, then the guest leaves
      if (t.data().ownerId === uid) await updateDoc(doc(fs, base), { ownerId: nu });
      await deleteDoc(doc(fs, base + "/members/" + uid)).catch(function () {});
      await deleteDoc(indexRef(id)).catch(function () {});
    }
  }

  var authApi = {
    info: info,
    // Keeps the same uid, so every trip the guest made or joined stays theirs.
    google: async function () {
      var u = cu(), provider = new GoogleAuthProvider();
      if (u && u.isAnonymous) {
        try { await linkWithPopup(u, provider); return { linked: true }; }
        catch (e) {
          if (e && e.code === "auth/credential-already-in-use") {
            var cred = GoogleAuthProvider.credentialFromError(e);
            if (cred) { await signInCarrying(function (a) { return signInWithCredential(a, cred); }); reloadSoon(); return { switched: true }; }
          }
          throw e;
        }
      }
      throw new Error("already signed in");
    },
    emailUp: async function (email, pw) {
      var u = cu();
      if (!u || !u.isAnonymous) throw new Error("already signed in");
      await linkWithCredential(u, EmailAuthProvider.credential(email, pw));
      return { linked: true };
    },
    emailIn: async function (email, pw) {
      await signInCarrying(function (a) { return signInWithEmailAndPassword(a, email, pw); });
      reloadSoon();
      return { switched: true };
    },
    reset: function (email) { return sendPasswordResetEmail(auth, email); },
    signOut: async function () { await signOut(auth); reloadSoon(); },
    // Re-checks who you are first, cleans up your data, and only then deletes the sign-in itself.
    // Safe to run again if it stops half way: every step skips what is already gone.
    deleteAccount: async function (opts) {
      var u = cu();
      if (!u || u.isAnonymous) throw new Error("no account");
      opts = opts || {};
      var google = (u.providerData || []).some(function (p) { return p && p.providerId === "google.com"; });
      if (google) await reauthenticateWithPopup(u, new GoogleAuthProvider());
      else await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, opts.password || ""));
      var ids = await colDocs("users/" + uid + "/trips");
      for (var i = 0; i < ids.length; i++) {
        var id = ids[i], t = await getDoc(doc(fs, "trips/" + id));
        if (t.exists()) {
          if (t.data().ownerId === uid && opts.deleteOwned) await purgeTrip(id);
          else await leaveTrip(id);
        }
        await deleteDoc(indexRef(id));
      }
      await deleteUser(u);
      try { localStorage.removeItem("packlobby_name_" + uid); } catch (e) {}
      reloadSoon();
    },
    setName: function (name) {
      var u = cu();
      if (u && !u.isAnonymous && name) return updateProfile(u, { displayName: name }).catch(function () {});
      return Promise.resolve();
    }
  };

  return {
    auth: authApi,
    db: { doc: docRef, collection: colRef },
    user: {
      me: async function () { return { id: uid }; },
      can: async function () { return true; },
      profiles: async function () { return {}; }
    },
    join: join,
    uid: uid
  };
}
