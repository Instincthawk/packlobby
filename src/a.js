(function () {
  "use strict";
  var TYPES = ["city", "beach", "trek", "road", "work"];
  var CLIMATES = ["hot", "mild", "cold", "wet"];
  var GROUPS = ["Documents", "Clothing", "Toiletries and health", "Electronics", "Gear", "Other"];
  var TYPE_LABEL = { city: "City break", beach: "Beach", trek: "Trek", road: "Road trip", work: "Work" };
  var CLIM_LABEL = { hot: "Hot", mild: "Mild", cold: "Cold", wet: "Wet" };
  var $ = function (id) { return document.getElementById(id); };
  // Small footer with the legal pages (home screen and trip menu). Plain links, same tab.
  function legalLinks() { return '<nav class="legal" aria-label="Legal"><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="delete-account.html">Delete account</a></nav>'; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

//ITEMS//

  // ---------- icons ----------
  var P = {
    back: "M15 5l-7 7 7 7", plus: "M12 5v14M5 12h14", pencil: "M4 20l4-1 11-11-3-3L5 16zM14 7l3 3",
    adduser: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c.6-3.5 3-5 6-5s5.4 1.5 6 5M18 8v6M15 11h6",
    lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
    down: "M6 9l6 6 6-6", bell: "M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21a2 2 0 0 0 4 0",
    pin: "M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13", copy: "M9 9h10v11H9zM5 15V4h10", undo: "M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3",
    sliders: "M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4", suit: "M5 8h14v12H5zM9 8V6a3 3 0 0 1 6 0v2M5 13h14", plan: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14", act: "M13 2 4 14h7l-1 8 9-12h-7z", must: "M4 5h16v14H4zM8.5 12l2.5 2.5 4.5-5", eat: "M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2.2 2-3 5-3 8h3v10", tick: "M5 12.5l4.5 4.5L19 7.5", share: "M12 15V3M8 7l4-4 4 4M7 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-1",
    list: "M5 8h14v12H5zM9 8V6a3 3 0 0 1 6 0v2M5 13h14",
    who: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c.6-3.4 3-5 6-5s5.4 1.6 6 5M17 11a2.4 2.4 0 1 0 0-4.8M17.5 14.2c2.3.3 3.4 1.8 3.7 4.3",
    money: "M3 7h18v12H3zM3 11h18M16 15h2", notes: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5", alerts: "M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21a2 2 0 0 0 4 0"
  };
  function ic(n, s, w, col) { return '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="' + (col || "currentColor") + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + P[n] + '"/></svg>'; }

  // ---------- storage layer ----------
  var db = null, user = null, shared = false, joinTrip = null, auth = null;
  var me = { id: "local" };
  var canWrite = true, noId = false;
  function clone(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
  function memDb() { // single-person stand-in with the same calls as the real store
    var data = {}, subs = [];
    function last(p) { return p.split("/").pop(); }
    function parent(p) { return p.split("/").slice(0, -1).join("/"); }
    function notify() { setTimeout(function () { subs.slice().forEach(function (f) { f(); }); }, 0); }
    function docRef(path) {
      return {
        id: last(path), path: path,
        set: function (d) { data[path] = clone(d); notify(); return Promise.resolve(); },
        update: function (d) { data[path] = Object.assign({}, data[path], clone(d)); notify(); return Promise.resolve(); },
        delete: function () { delete data[path]; notify(); return Promise.resolve(); },
        onSnapshot: function (next) {
          var f = function () { var v = data[path]; next({ id: last(path), exists: v !== undefined, data: function () { return clone(v); } }); };
          subs.push(f); setTimeout(f, 0);
          return function () { subs = subs.filter(function (x) { return x !== f; }); };
        },
        collection: function (c) { return colRef(path + "/" + c); }
      };
    }
    function colRef(path) {
      return {
        path: path,
        doc: function (id) { return docRef(path + "/" + (id || ("m" + Math.random().toString(36).slice(2, 10)))); },
        onSnapshot: function (next) {
          var f = function () {
            var docs = Object.keys(data).filter(function (k) { return parent(k) === path; }).sort().map(function (k) {
              return { id: last(k), exists: true, data: function () { return clone(data[k]); } };
            });
            next({ docs: docs, size: docs.length, empty: !docs.length });
          };
          subs.push(f); setTimeout(f, 0);
          return function () { subs = subs.filter(function (x) { return x !== f; }); };
        }
      };
    }
    return { doc: docRef, collection: colRef, _data: data };
  }

  // ---------- state ----------
  var view = "home";        // home | create | trip
  var tab = "list";         // list | who | money | plan | notes | alerts | details
  var cur = null, trips = [], tripDoc = null;
  var members = {}, items = {}, notes = {}, reminders = {}, expenses = {};
  var plan = {}, planLoaded = false, planDay = 1, planCat = "all", planSheet = null, planArmed = null, planTimer = null, exPlan = true, exNote = true;
  var memLoaded = false, itemsLoaded = false, expLoaded = false, notesLoaded = false, remLoaded = false;
  var unsubs = [], joinedWritten = false, rtok = 0, nameCache = {};
  var expanded = null, whoSel = "all", catSel = "all", query = "";
  var menuOpen = false, delArmed = false, delTimer = null;
  var editingExp = null, draft = null, armedDel = null, armedTimer = null, noteArmed = null, noteTimer = null, remArmed = null, remTimer = null;
  var dismissedMem = {}, shownRem = null, dueTimer = null, lastNm = {};
  var newC = { name: "", type: "city", nights: 5, climate: "mild", intl: false, laundry: false, camera: false };
  var detC = null, saveTimer = null;
  var pendingJoin = null, nameOpen = false, authOpen = false, installEvt = null, delOpen = false, delBusy = false, authMode = "up", authBusy = false, authEmail = "", outArmed = false, outTimer = null, showInvBox = false, copyFb = false, skelTimer = null;
  var AVC = ["#EBD5C6", "#CFE1D6", "#D9D4EC", "#F3E3B5", "#CFE0EE", "#EBD0DC", "#D6E3C2"];
  var TINT = ["#F8EEE8", "#ECF4EF", "#F1EFF9", "#FAF3DF", "#EDF3F8", "#F7EBF0", "#EFF4E6"];

  function tripPath() { return "trips/" + cur; }
  function itemRef(id) { return db.doc(tripPath() + "/items/" + id); }
  function isOwner() { return !!(tripDoc && tripDoc.ownerId === me.id); }
  function fail(e) {
    var code = String((e && e.code) || "").replace(/^firestore\//, "");
    try { console.warn("Packlobby save failed:", code, e && e.message); } catch (x) {}
    toast(code === "permission-denied" || code === "invalid_argument" || code === "not_granted"
      ? "Could not save (not allowed). Reload the page and try again."
      : code === "unavailable" || code === "deadline-exceeded" ? "Could not save. No connection, try again."
      : code === "quota_exceeded" || code === "resource-exhausted" ? "This page is full. Delete an old trip first." : "Could not save. Try again." + (code ? " (" + code + ")" : ""));
  }
  // ---------- helpers ----------
  function normalizeNights(raw) { var n = parseFloat(raw); if (!isFinite(n)) return 1; n = Math.floor(n); return n < 1 ? 1 : n > 60 ? 60 : n; }
  function cleanSettings(s) {
    s = s && typeof s === "object" ? s : {};
    return { type: TYPES.indexOf(s.type) === -1 ? "city" : s.type, nights: normalizeNights(s.nights),
      climate: CLIMATES.indexOf(s.climate) === -1 ? "mild" : s.climate, intl: s.intl === true, laundry: s.laundry === true, camera: s.camera === true };
  }
  function announce(msg) { $("sr").textContent = ""; setTimeout(function () { $("sr").textContent = msg; }, 30); }
  var toastT = null;
  function toast(msg) {
    $("toastText").textContent = msg; $("toast").hidden = false; announce(msg);
    clearTimeout(toastT); toastT = setTimeout(function () { $("toast").hidden = true; }, 2600);
  }
  function myName() { try { return String(localStorage.getItem("packlobby_name_" + me.id) || "").replace(/\s+/g, " ").trim().slice(0, 20); } catch (e) { return ""; } }
  function setMyName(v) { try { localStorage.setItem("packlobby_name_" + me.id, v); } catch (e) {} }
  function names(ids) {
    var out = {}, n = 0;
    ids = ids.slice().sort();
    ids.forEach(function (id) {
      var nm;
      if (id === me.id) nm = "You";
      else if (members[id] && members[id].name) nm = String(members[id].name).slice(0, 20);
      else nm = "Friend " + (++n);
      out[id] = { name: nm };
    });
    return out;
  }
  function nmOf(id) { return nameCache[id] ? nameCache[id].name : "A friend"; }
  function initial(id) { var n = id === me.id ? "You" : nmOf(id); return (n.charAt(0) || "?").toUpperCase(); }
  function otherIds() { return Object.keys(members).filter(function (id) { return id !== me.id; }).sort(); }
  function avIdx(id) { var i = otherIds().indexOf(id); return i < 0 ? -1 : i % AVC.length; }
  function avBg(id) { if (id === me.id) return "#111"; var i = avIdx(id); return i < 0 ? "#E4E4E0" : AVC[i]; }
  function av(id, cls, style) {
    return '<span class="av ' + (cls || "") + '" style="background:' + avBg(id) + ";color:" + (id === me.id ? "#fff" : "#111") + ";" + (style || "") + '">' + esc(initial(id)) + "</span>";
  }
  function photoCls(t) { return "ph-" + (TYPES.indexOf(t) < 0 ? "city" : t); }
  function tripLabel(s) { return TYPE_LABEL[s.type] + ", " + s.nights + (s.nights === 1 ? " night" : " nights"); }
  function fmt(n) { var r = Math.round(n * 100) / 100; return r.toLocaleString("en-IN", { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function fmtWhen(ms) {
    var d = new Date(ms);
    return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  function fmtShort(ms) {
    var d = new Date(ms);
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  function rel(ms) {
    var m = Math.round((ms - Date.now()) / 60000);
    if (m < 1) return "now";
    if (m < 60) return "in " + m + (m === 1 ? " minute" : " minutes");
    var h = Math.round(m / 60); if (h < 36) return "in " + h + (h === 1 ? " hour" : " hours");
    var d = Math.round(h / 24); return "in " + d + (d === 1 ? " day" : " days");
  }
  function ghosts(n) {
    var o = [1, 0.65, 0.3], h = "";
    for (var i = 0; i < n; i++) h += '<div class="ghost" style="opacity:' + o[i] + '"><b></b><div><span></span><span></span></div></div>';
    return h;
  }

  // Items visible for this trip, grouped, merged with shared state.
  function ovq(st, base) { var n = st && st.qty; return (typeof n === "number" && n >= 1 && n <= 99) ? Math.floor(n) : base; }
  function build() {
    var s = cleanSettings(tripDoc.settings), groups = [], map = {};
    ITEMS.forEach(function (it) {
      if (!it.show(s)) return;
      var st = items[it.id] || {};
      if (st.removed) return;
      if (!map[it.g]) { map[it.g] = []; groups.push(it.g); }
      map[it.g].push({ id: it.id, name: it.n, note: it.note || "", qty: ovq(st, it.q ? it.q(s) : 0), custom: false, st: st });
    });
    Object.keys(items).filter(function (k) { return items[k].custom && !items[k].removed; })
      .sort(function (a, b) { return (items[a].addedAt || 0) - (items[b].addedAt || 0); })
      .forEach(function (k) {
        var g = GROUPS.indexOf(items[k].group) === -1 ? "Other" : items[k].group;
        if (!map[g]) { map[g] = []; groups.push(g); }
        map[g].push({ id: k, name: String(items[k].name || "Item").slice(0, 60), note: "", qty: ovq(items[k], 0), custom: true, st: items[k] });
      });
    groups.sort(function (a, b) { return GROUPS.indexOf(a) - GROUPS.indexOf(b); });
    return groups.map(function (g) { return { name: g, items: map[g] }; });
  }
  function isPacked(it) { return it.st.packed === true && (it.st.packedQty || 0) === it.qty; }
  function isStale(it) { return it.st.packed === true && !isPacked(it); }
  function stateOf(it) {
    var st = it.st, a = st.assignee;
    if (isStale(it)) return "stale";
    if (!a) return "none";
    var pk = isPacked(it);
    if (st.status === "asked") return a === me.id ? "askMe" : "asked";
    if (a === me.id) return pk ? "minePacked" : "mine";
    return pk ? "otherPacked" : "other";
  }

  // ---------- writes ----------
  function writeItem(id, patch) { return itemRef(id).set(Object.assign({}, items[id] || {}, patch)).catch(fail); }
  function setQty(it, n) { n = Math.max(1, Math.min(99, n)); return writeItem(it.id, { qty: n, packed: false, packedQty: 0 }); }
  function assign(it, value) {
    if (value === "") return writeItem(it.id, { assignee: null, status: null, from: null, packed: false, packedQty: 0 });
    if (value === me.id) return writeItem(it.id, { assignee: me.id, status: "taking", from: null, packed: false, packedQty: 0 });
    return writeItem(it.id, { assignee: value, status: "asked", from: me.id, packed: false, packedQty: 0 });
  }
  function tick(it, on) {
    if (on) return writeItem(it.id, { assignee: me.id, status: "taking", from: null, packed: true, packedQty: it.qty });
    return writeItem(it.id, { packed: false, packedQty: 0 });
  }
  function removeItem(it) {
    var p = it.custom ? itemRef(it.id).delete().catch(fail)
      : writeItem(it.id, { removed: true, assignee: null, status: null, from: null, packed: false, packedQty: 0 });
    toast(it.name + " removed."); expanded = null;
    return p;
  }
  var flat = [];
  function findItem(id) { for (var i = 0; i < flat.length; i++) if (flat[i].id === id) return flat[i]; return null; }
