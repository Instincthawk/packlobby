// Stand-in for firebase/auth used by the test build. Accounts live in localStorage (shared by all test pages,
// like the real backend); the signed-in identity of one page lives in sessionStorage (like one phone's browser).
var AK = "shim_accounts", SK = "shim_auth", RK = "shim_resets";
function ls(k, d) { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } }
function lsSet(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
function ss() { try { return JSON.parse(sessionStorage.getItem(SK) || "null"); } catch (e) { return null; } }
function ssSet(v) { if (v) sessionStorage.setItem(SK, JSON.stringify(v)); else sessionStorage.removeItem(SK); }
function err(code) { var e = new Error("Firebase: Error (" + code + ")."); e.code = code; return e; }
var auth = { currentUser: null };
function apply(st) {
  if (st) { window.__UID = st.uid; auth.currentUser = { uid: st.uid, isAnonymous: !!st.anon, email: st.email || null, displayName: st.name || null, providerData: st.email && (ls(AK, {})[st.email] || {}).google ? [{ providerId: "google.com" }] : st.email ? [{ providerId: "password" }] : [] }; }
  else auth.currentUser = null;
}
export function getAuth() {
  var st = ss();
  if (st) apply(st); else apply({ uid: window.__UID, anon: true });
  return auth;
}
auth.authStateReady = function () { return Promise.resolve(); };
export function signInAnonymously() { if (!auth.currentUser) apply({ uid: window.__UID, anon: true }); return Promise.resolve(); }
export function onAuthStateChanged(a, cb) { setTimeout(function () { cb(auth.currentUser); }, 20); return function () {}; }
export function initializeApp(c) { return { c }; }

export function GoogleAuthProvider() {}
GoogleAuthProvider.credentialFromError = function (e) { return e && e.cred || null; };
export var EmailAuthProvider = { credential: function (email, pw) { return { email: email, pw: pw, kind: "password" }; } };

function save(st) { ssSet(st); apply(st); }
export function linkWithPopup(u, provider) {
  if (window.__GOOGLE_FAIL) return Promise.reject(err(window.__GOOGLE_FAIL));
  var g = window.__GOOGLE || { email: "gina@example.com", name: "Gina Rossi Longname" };
  var acc = ls(AK, {});
  if (acc[g.email]) { var e = err("auth/credential-already-in-use"); e.cred = { kind: "google", email: g.email }; return Promise.reject(e); }
  acc[g.email] = { uid: u.uid, name: g.name, google: true }; lsSet(AK, acc);
  save({ uid: u.uid, anon: false, email: g.email, name: g.name });
  return Promise.resolve();
}
// Side connection (initializeAuth on a second app): its own signed-in user, kept in memory only.
// Firestore writes made through that app act as this user (see window.__SHIM_UIDS in firestore.js).
export var inMemoryPersistence = {};
export function initializeAuth(app) { return { currentUser: null, side: true, app: app }; }
function sideSignIn(a, acc, email) {
  a.currentUser = { uid: acc.uid, isAnonymous: false, email: email, displayName: acc.name || null, providerData: [{ providerId: acc.google ? "google.com" : "password" }] };
  (window.__SHIM_UIDS = window.__SHIM_UIDS || {})[a.app.name] = acc.uid;
  return Promise.resolve();
}
export function updateCurrentUser(a, u) { save({ uid: u.uid, anon: false, email: u.email, name: u.displayName || "" }); return Promise.resolve(); }
export function signInWithCredential(a, cred) {
  var acc = ls(AK, {})[cred.email];
  if (!acc) return Promise.reject(err("auth/user-not-found"));
  if (a && a.side) return sideSignIn(a, acc, cred.email);
  save({ uid: acc.uid, anon: false, email: cred.email, name: acc.name || "" });
  return Promise.resolve();
}
export function linkWithCredential(u, cred) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cred.email)) return Promise.reject(err("auth/invalid-email"));
  if (String(cred.pw).length < 6) return Promise.reject(err("auth/weak-password"));
  var acc = ls(AK, {});
  if (acc[cred.email]) return Promise.reject(err("auth/email-already-in-use"));
  acc[cred.email] = { uid: u.uid, pw: cred.pw }; lsSet(AK, acc);
  save({ uid: u.uid, anon: false, email: cred.email, name: "" });
  return Promise.resolve();
}
export function signInWithEmailAndPassword(a, email, pw) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return Promise.reject(err("auth/invalid-email"));
  var acc = ls(AK, {})[email];
  if (!acc || acc.pw !== pw) return Promise.reject(err("auth/invalid-credential"));
  if (a && a.side) return sideSignIn(a, acc, email);
  save({ uid: acc.uid, anon: false, email: email, name: acc.name || "" });
  return Promise.resolve();
}
export function sendPasswordResetEmail(a, email) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return Promise.reject(err("auth/invalid-email"));
  var r = ls(RK, []); r.push(email); lsSet(RK, r); return Promise.resolve();
}
export function signOut() { save({ uid: "g" + Math.random().toString(36).slice(2, 12), anon: true }); return Promise.resolve(); }
export function updateProfile(u, p) {
  var st = ss() || {}; st.name = p.displayName; save(st);
  var acc = ls(AK, {}); if (st.email && acc[st.email]) { acc[st.email].name = p.displayName; lsSet(AK, acc); }
  return Promise.resolve();
}

export function reauthenticateWithCredential(u, cred) {
  var acc = ls(AK, {})[cred.email];
  if (!acc || acc.pw !== cred.pw) return Promise.reject(err("auth/invalid-credential"));
  return Promise.resolve();
}
export function reauthenticateWithPopup() {
  if (window.__GOOGLE_FAIL) return Promise.reject(err(window.__GOOGLE_FAIL));
  return Promise.resolve();
}
export function deleteUser(u) {
  var st = ss() || {}, acc = ls(AK, {});
  if (st.email) { delete acc[st.email]; lsSet(AK, acc); }
  save({ uid: "g" + Math.random().toString(36).slice(2, 12), anon: true });
  return Promise.resolve();
}
