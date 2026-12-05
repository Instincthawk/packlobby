// In-memory Firestore stand-in for tests. Shared between pages through localStorage.
var KEY = "fbshim";
function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
function parent(p) { return p.split("/").slice(0, -1).join("/"); }
function last(p) { return p.split("/").pop(); }
// Each Firestore instance acts as the user of its app: the page's user, or a side connection's (initializeAuth).
export function getFirestore(app) { return { app: app }; }
function uidOf(fs) { var n = fs && fs.app && fs.app.name, m = window.__SHIM_UIDS; return (n && m && m[n]) || window.__UID; }
export function collection(fs, path) { return { type: "col", path: path, fs: fs }; }
export function where(f, op, v) { return { f: f, op: op, v: v }; }
export function query(col) { return { type: "col", path: col.path, fs: col.fs, filters: Array.prototype.slice.call(arguments, 1) }; }
export function getDocs(ref) {
  var d = load(), rows = Object.keys(d).filter(function (k) { return parent(k) === ref.path; }).sort();
  (ref.filters || []).forEach(function (f) { rows = rows.filter(function (k) { return d[k] && d[k][f.f] === f.v; }); });
  var docs = rows.map(function (k) { return docSnap(k, d[k]); });
  return Promise.resolve({ docs: docs, size: docs.length, empty: !docs.length });
}
export function doc(a, path) {
  if (a && a.type === "col") {
    var id = ("a" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36)).replace(/[^A-Za-z0-9]/g, "x").slice(0, 20);
    return { type: "doc", path: a.path + "/" + id, id: id, fs: a.fs };
  }
  return { type: "doc", path: path, id: last(path), fs: a };
}
function denied() { var e = new Error("Missing or insufficient permissions."); e.code = "permission-denied"; return e; }
// Rough copy of firestore.rules: who may write where (field checks are left to the real rules).
function canWrite(ref, d, data) {
  var path = ref.path, u = uidOf(ref.fs), s = path.split("/");
  if (s[0] === "users") return s[1] === u;
  if (s[0] !== "trips") return false;
  if (s.length === 2) {
    var t = d[path]; if (!t) return true;
    if (t.ownerId !== u) return false;
    // owner may hand the trip only to someone already in it
    return !data || !("ownerId" in data) || data.ownerId === t.ownerId || !!d[path + "/members/" + data.ownerId];
  }
  var trip = d["trips/" + s[1]], owner = trip && trip.ownerId === u;
  if (s[2] === "members") return s[3] === u || owner;
  return owner || !!d["trips/" + s[1] + "/members/" + u];
}
export function setDoc(ref, data, opts) {
  var d = load();
  if (!canWrite(ref, d, data)) return Promise.reject(denied());
  d[ref.path] = (opts && opts.merge) ? Object.assign({}, d[ref.path], JSON.parse(JSON.stringify(data))) : JSON.parse(JSON.stringify(data));
  save(d); return Promise.resolve();
}
export function updateDoc(ref, data) {
  var d = load();
  if (!canWrite(ref, d, data)) return Promise.reject(denied());
  if (!d[ref.path]) return Promise.reject(new Error("not-found"));
  d[ref.path] = Object.assign({}, d[ref.path], JSON.parse(JSON.stringify(data))); save(d); return Promise.resolve();
}
export function deleteDoc(ref) {
  var d = load();
  if (!canWrite(ref, d)) return Promise.reject(denied());
  delete d[ref.path]; save(d); return Promise.resolve();
}
function docSnap(path, v) { return { id: last(path), exists: function () { return v !== undefined; }, data: function () { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); } }; }
export function getDoc(ref) { var d = load(); return Promise.resolve(docSnap(ref.path, d[ref.path])); }
export function onSnapshot(ref, next, err) {
  if (ref.type === "col" && ref.path === "trips") { setTimeout(function () { err && err(denied()); }, 0); return function () {}; }
  var lastJson = null, alive = true;
  function tick() {
    if (!alive) return;
    var d = load(), out;
    if (ref.type === "doc") out = d[ref.path];
    else out = Object.keys(d).filter(function (k) { return parent(k) === ref.path; }).sort().map(function (k) { return [k, d[k]]; });
    var j = JSON.stringify(out);
    if (j !== lastJson) {
      lastJson = j;
      if (ref.type === "doc") next(docSnap(ref.path, out));
      else { var docs = out.map(function (kv) { return docSnap(kv[0], kv[1]); }); next({ docs: docs, size: docs.length, empty: !docs.length }); }
    }
  }
  var iv = setInterval(tick, 120); setTimeout(tick, 0);
  return function () { alive = false; clearInterval(iv); };
}
