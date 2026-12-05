
  // ---------- copy list + invite ----------
  function renderFb() {
    var box = $("fbslot");
    if (!copyFb) { box.innerHTML = ""; return; }
    if (box.firstChild) return;
    box.innerHTML = '<div class="card"><p style="font-size:14px;margin:0">Copying was blocked. Select all and copy the text below.</p><label class="lbl" for="fbtext">Select all and copy this text</label><textarea class="fbbox" id="fbtext" readonly></textarea><button type="button" class="btn out" data-a="fbclose" style="height:52px">Close</button></div>';
    $("fbtext").value = $("export").value;
  }
  function doCopy() {
    var text = $("export").value;
    function fallback() { copyFb = true; tab = "list"; $("fbslot").innerHTML = ""; renderTrip(); setTimeout(function () { var t = $("fbtext"); if (t) { t.focus(); t.select(); } }, 30); toast("Copying was blocked. Select all and copy the text below."); }
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast("List copied."); }, fallback); else fallback(); } catch (e) { fallback(); }
  }
  function copyInvite() {
    var url = inviteUrl();
    function fb() { showInvBox = true; renderInv(); var b = $("invbox"); if (b) { b.focus(); b.select(); } }
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { toast("Invite link copied. Send it to your friends."); }, fb); else fb(); } catch (e) { fb(); }
  }

  // ---------- home ----------
  function greeting() { var h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }
  var homeKey = "";
  function renderHome() {
    var name = myName(), top = $("homeTop"), body = $("homeBody");
    renderBanners($("banners"));
    var key = name ? "g|" + name + "|" + greeting() : "f";
    if (key !== homeKey) {
      homeKey = key;
      if (!name) {
        top.innerHTML = '<div style="display:flex;flex-direction:column;gap:18px"><div style="display:flex;flex-direction:column;gap:6px;padding:0 4px"><div class="logo"><i>' + ic("suit", 20, 1.7, "#fff") + '</i>Packlobby</div><p class="meta" style="font-size:15px">Who\'s bringing what, and who paid.</p></div>' +
          '<div><div class="fan"><span class="pho ph-trek"></span><span class="pho ph-beach"></span><span class="pho ph-road"></span></div><div class="namecard"><label class="lbl" for="fname" style="font-size:15px;color:#111;font-weight:400;padding-left:6px">What should friends call you?</label>' +
          '<div class="namepill"><input id="fname" type="text" maxlength="20" autocomplete="nickname" placeholder="For example: Roy"><button type="button" class="pill" data-a="fsave">Save name</button></div><p class="meta" style="padding:0 6px">Friends see this name next to the items you bring.</p>' + signedLine("") + '</div></div></div>';
      } else {
        top.innerHTML = '<div class="greet"><span class="av">' + esc(name.charAt(0).toUpperCase()) + '</span><div style="flex:1;min-width:0"><span class="meta" style="display:block">' + greeting() + '</span><span class="title" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(name) + '</span></div><button type="button" class="circ" data-a="edname" aria-label="Edit your name">' + ic("pencil", 18, 1.8, "#111") + '</button><button type="button" class="circ o" data-a="newtrip" aria-label="Plan a new trip">' + ic("plus", 20, 1.8, "#111") + "</button></div>";
      }
    }
    var ts = trips.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var h = "";
    if (!ts.length) {
      h += '<h2 class="sec" style="padding:0 4px">Your trips</h2><div class="ghosttrip"><i></i><div style="display:flex;flex-direction:column;gap:2px"><span style="font-size:15px">No trips yet. Plan your first one below.</span><span class="meta">Your trips appear here as photo cards.</span></div></div>';
      h += '<p class="tip">Got an invite link from a friend? Open it on this device and you will join their trip.</p>';
      h += '<button type="button" class="btn out" data-a="newtrip" style="height:52px">Plan a new trip</button>';
    } else {
      h += '<div class="row sb" style="padding:0 4px;align-items:baseline"><h2 class="sec">Your trips</h2><span class="meta" style="font-size:14px">Newest first</span></div>';
      var f = ts[0], fs = cleanSettings(f.settings);
      h += '<div class="stack"><div class="feature"><div class="row" style="gap:8px;padding:0 6px">' + ic("pin", 18, 1.7) + '<strong style="font-weight:400;font-size:21px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(f.name || "Trip") + '</strong></div><div class="ph pho ' + photoCls(fs.type) + '"><span class="glass">' + esc(tripLabel(fs)) + '</span></div><button type="button" class="btn" data-a="open" data-id="' + esc(f.id) + '" aria-label="Open ' + esc(f.name || "trip") + '">Open trip</button></div></div>';
      if (ts.length > 1) {
        h += '<div class="grid2">' + ts.slice(1).map(function (t) { var s = cleanSettings(t.settings); return '<button type="button" class="mini ' + photoCls(s.type) + '" data-a="open" data-id="' + esc(t.id) + '" aria-label="Open ' + esc(t.name || "trip") + '"><b>' + esc(t.name || "Trip") + "</b><span>" + esc(tripLabel(s)) + "</span></button>"; }).join("") + "</div>";
      }
    }
    if (name) h += installCard();
    if (auth && name) h += accountCard();
    h += legalLinks();
    body.innerHTML = h;
    renderNameSheet();
  }
  // Under the name prompt: guests get the sign-in link; a signed-in account (new device, no name saved yet) is told so.
  function signedLine(style) {
    if (!auth) return "";
    var i = auth.info();
    if (i.guest) return '<button type="button" class="txtbtn c" data-a="alogin" data-v="in"' + (style ? ' style="' + style + '"' : "") + '>Already have an account? Sign in</button>';
    return '<p class="meta" id="signedas" style="padding:0 6px;text-align:center' + (style ? ";" + style : "") + '">Signed in as ' + esc(i.email || i.name || "your account") + '. Add your name to continue.</p>';
  }
  function accountCard() {
    var i = auth.info();
    if (i.guest) {
      return '<div class="card acct"><div class="row" style="gap:12px"><span class="ai">' + ic("lock", 18, 1.7) + '</span><div style="display:flex;flex-direction:column;gap:2px;min-width:0"><strong style="font-weight:400;font-size:16px">Keep your trips safe</strong><span class="meta">Create a free account and your trips follow you to any phone.</span></div></div>' +
        '<button type="button" class="btn out" data-a="alogin" data-v="up" style="height:52px">Sign in or create account</button></div>';
    }
    return '<div class="card acct"><div class="row" style="gap:12px"><span class="ai">' + ic("lock", 18, 1.7) + '</span><div style="display:flex;flex-direction:column;gap:2px;min-width:0;flex:1"><span class="meta">Signed in as</span><strong class="mailline" style="font-weight:400">' + esc(i.email || i.name || "your account") + '</strong></div></div>' +
      '<button type="button" class="btn out' + (outArmed ? " armed" : "") + '" data-a="aout" style="height:52px">' + (outArmed ? "Tap again to sign out" : "Sign out") + '</button><button type="button" class="txtbtn c" data-a="adel">Delete account</button></div>';
  }
  function renderNameSheet() {
    var box = $("ovMenu");
    if (view !== "home") return;
    if (authOpen && auth) { renderAuth(box); return; }
    if (delOpen && auth) { renderDel(box); return; }
    if (pendingJoin && !myName()) {
      if (box.querySelector("#jname")) return;
      box.innerHTML = '<div class="joinS pho ph-beach" role="dialog" aria-modal="true" aria-labelledby="jh"><div class="row sb"><div class="row" style="gap:8px;font-size:20px"><i style="width:30px;height:30px;border-radius:10px;background:#fff;display:inline-flex;align-items:center;justify-content:center">' + ic("suit", 18, 1.7, "#111") + '</i>Packlobby</div></div>' +
        '<div style="display:flex;flex-direction:column;gap:14px"><p class="meta" style="color:#fff;opacity:.92;font-size:14px">Who\'s bringing what, and who paid. Plan the trip together: a recommended packing list, items split between friends, and shared trip expenses.</p>' +
        '<div class="jglass"><h3 id="jh" style="font-size:22px">Enter your name to join the trip</h3><label for="jname" style="font-size:13px;font-weight:300;opacity:.88">What should friends call you?</label><input id="jname" class="in" type="text" maxlength="20" autocomplete="nickname" placeholder="For example: Asha" style="background:#fff;color:#111;padding:15px 20px"><span style="font-size:13px;font-weight:300;opacity:.88">Type your name, then tap Save name. You will join the trip right after.</span></div>' +
        '<button type="button" class="btn white lg" data-a="jsave">Save name</button>' + signedLine("color:#fff") + '</div></div>';
      setTimeout(function () { var j = $("jname"); if (j) j.focus(); }, 30);
      return;
    }
    if (nameOpen) {
      if (box.querySelector("#nname")) return;
      box.innerHTML = '<div class="scrim" data-a="nclose"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Your name"><label class="lbl" for="nname" style="font-size:15px;color:#111;padding:0 6px 4px">What should friends call you?</label><input id="nname" class="in" type="text" maxlength="20" autocomplete="nickname" value="' + esc(myName()) + '"><p class="meta" style="padding:4px 6px">Friends see this name next to the items you bring.</p><button type="button" class="btn lg" data-a="nsave" style="margin-top:6px">Save name</button><button type="button" class="btn out" data-a="nclose" style="height:52px;margin-top:6px">Close</button></div>';
      setTimeout(function () { var j = $("nname"); if (j) { j.focus(); j.select(); } }, 30);
      return;
    }
    box.innerHTML = "";
  }
  function saveName(v, quiet) {
    v = String(v || "").replace(/\s+/g, " ").trim().slice(0, 20);
    if (!v) { toast("Type your name first."); return false; }
    setMyName(v); nameOpen = false; $("ovMenu").innerHTML = ""; homeKey = "";
    if (auth) auth.setName(v);
    if (!quiet) toast("Saved. Friends will see " + v + ".");
    if (pendingJoin) { var pj = pendingJoin; pendingJoin = null; doJoin(pj); }
    renderHome();
    return true;
  }



  // ---------- install as an app ----------
  function isStandalone() { try { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true; } catch (e) { return false; } }
  function isIOS() { var ua = navigator.userAgent || ""; return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
  function installHidden() { try { return localStorage.getItem("packlobby_install_x") === "1"; } catch (e) { return false; } }
  function installCard() {
    if (isStandalone() || installHidden()) return "";
    var inner = function (title, text, btn) {
      return '<div class="card acct"><div class="row" style="gap:12px"><span class="ai">' + ic("suit", 18, 1.7) + '</span><div style="display:flex;flex-direction:column;gap:2px;min-width:0"><strong style="font-weight:400;font-size:16px">' + title + '</strong><span class="meta">' + text + '</span></div></div>' + btn +
        '<button type="button" class="txtbtn c" data-a="instx">Not now</button></div>';
    };
    if (installEvt) return inner("Install Packlobby", "Opens like an app, with its own icon on your phone.", '<button type="button" class="btn lg" data-a="instgo">Install</button>');
    if (isIOS()) return inner("Add Packlobby to your Home Screen", "Open this page in Safari, tap the Share button " + ic("share", 15, 1.8) + ", then choose Add to Home Screen.", "");
    return "";
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; if (view === "home" && !installHidden()) { homeKey = ""; renderHome(); } });
  window.addEventListener("appinstalled", function () { installEvt = null; if (view === "home") { homeKey = ""; renderHome(); } });
  function installGo() {
    var ev = installEvt; if (!ev) return;
    installEvt = null;
    try { ev.prompt(); (ev.userChoice || Promise.resolve()).then(function () {}, function () {}); } catch (e) {}
    homeKey = ""; if (view === "home") renderHome();
  }
  function installHide() { try { localStorage.setItem("packlobby_install_x", "1"); } catch (e) {} homeKey = ""; if (view === "home") renderHome(); }
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }

  // ---------- account: sign in / create account ----------
  var G_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  var AUTH_MSG = {
    "invalid-email": "That email address does not look right.",
    "weak-password": "Use at least 6 characters for the password.",
    "email-already-in-use": "That email already has an account. Tap Sign in instead.",
    "invalid-credential": "Wrong email or password.", "wrong-password": "Wrong email or password.", "user-not-found": "Wrong email or password.",
    "missing-password": "Enter your password.",
    "too-many-requests": "Too many tries. Wait a few minutes and try again.",
    "network-request-failed": "No connection. Check the internet and try again.",
    "operation-not-allowed": "This sign-in method is not turned on yet.",
    "unauthorized-domain": "Sign-in is not allowed on this website address yet.",
    "popup-blocked": "Your browser blocked the Google window. Allow pop-ups, or use email instead.",
    "operation-not-supported-in-this-environment": "Google sign-in does not work in this browser. Use email instead.",
    "account-exists-with-different-credential": "That email is already used with another sign-in method.",
    "requires-recent-login": "Please sign in again, then retry."
  };
  var AUTH_QUIET = { "popup-closed-by-user": 1, "cancelled-popup-request": 1, "user-cancelled": 1 };
  function authCode(e) { return String((e && e.code) || "").replace(/^auth\//, ""); }
  function firstName(n) { return String(n || "").trim().split(/\s+/)[0].slice(0, 20); }
  function applyAccountName() {
    if (!auth) return;
    var i = auth.info();
    if (!i.guest && i.name && !myName()) saveName(firstName(i.name), true);
  }
  function openAuth(mode) {
    if (!auth) return;
    authOpen = true; authMode = mode === "in" || mode === "reset" ? mode : "up"; authBusy = false;
    $("toast").hidden = true; $("ovMenu").innerHTML = ""; renderNameSheet();
  }
  function closeAuth() { authOpen = false; authBusy = false; $("ovMenu").innerHTML = ""; renderNameSheet(); }
  function renderAuth(box) {
    if (box.querySelector("#aemail")) return;
    var up = authMode === "up", rs = authMode === "reset";
    var title = rs ? "Reset your password" : up ? "Create your account" : "Welcome back";
    var sub = rs ? "We will email you a link to choose a new password." : up ? "Free, and your trips follow you to any phone." : "Sign in to see your trips on this phone.";
    var h = '<div class="scrim" data-a="aclose"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="ah"><h3 id="ah" style="font-size:22px;padding:0 6px;font-weight:400">' + title + '</h3><p class="meta" style="padding:0 6px 6px">' + sub + "</p>";
    if (!rs) h += '<button type="button" class="btn out gbtn" data-a="agoogle" id="agoogle" style="height:52px">' + G_SVG + 'Continue with Google</button><div class="or">or use email</div>';
    if (authMode === "in" && trips.length && auth.info().guest) h += '<p class="meta" id="acarry" style="margin:2px 0 6px;padding:0 6px">Your ' + trips.length + (trips.length === 1 ? " trip" : " trips") + ' from this phone will move to the account you sign in to.</p>';
    h += '<label class="lbl" for="aemail">Email</label><input id="aemail" class="in" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="120" value="' + esc(authEmail) + '">';
    if (!rs) h += '<label class="lbl" for="apass" style="margin-top:4px">Password' + (up ? " (at least 6 characters)" : "") + '</label><input id="apass" class="in" type="password" autocomplete="' + (up ? "new-password" : "current-password") + '" maxlength="100">';
    h += '<p class="aerr" id="aerr" role="alert" hidden></p><button type="button" class="btn lg" data-a="asubmit" id="asubmit" style="margin-top:6px">' + (rs ? "Send reset link" : up ? "Create account" : "Sign in") + "</button>";
    if (authMode === "in") h += '<button type="button" class="txtbtn c" data-a="amode" data-v="reset">Forgot password?</button>';
    h += '<button type="button" class="txtbtn c" data-a="amode" data-v="' + (up ? "in" : rs ? "in" : "up") + '">' + (up ? "Already have an account? Sign in" : rs ? "Back to sign in" : "New here? Create an account") + "</button>";
    h += '<button type="button" class="btn out" data-a="aclose" style="height:52px;margin-top:2px">Not now, continue as guest</button></div>';
    box.innerHTML = h;
    if (rs) setTimeout(function () { var e = $("aemail"); if (e) e.focus(); }, 30);
  }
  function setAuthErr(msg, fid) {
    var el = $("aerr"); if (!el) return;
    el.textContent = msg || ""; el.hidden = !msg;
    ["aemail", "apass"].forEach(function (k) { var f = $(k); if (f) f.classList.toggle("err", !!msg && k === fid); });
    if (msg && fid && $(fid)) $(fid).focus();
  }
  function setAuthBusy(on) {
    authBusy = on;
    var b = $("asubmit"), g = $("agoogle");
    if (b) { b.disabled = on; if (on) b.setAttribute("data-t", b.textContent), b.textContent = "Please wait"; else if (b.getAttribute("data-t")) b.textContent = b.getAttribute("data-t"); }
    if (g) g.disabled = on;
  }
  function authFail(e) {
    setAuthBusy(false);
    var c = authCode(e);
    try { console.warn("Packlobby sign-in failed:", c, e && e.message); } catch (x) {}
    if (AUTH_QUIET[c]) return;
    setAuthErr(AUTH_MSG[c] || ("Could not sign in. Try again." + (c ? " (" + c + ")" : "")), "");
  }
  function authDone(msg) {
    authOpen = false; authBusy = false; authEmail = ""; outArmed = false;
    $("ovMenu").innerHTML = ""; homeKey = "";
    var i = auth.info(); if (!i.name && myName()) auth.setName(myName());
    applyAccountName();
    toast(msg); if (view === "home") renderHome();
  }
  function authSwitched() { toast("Signed in. Loading your trips."); }
  function submitAuth() {
    if (!auth || authBusy) return;
    var em = String(($("aemail") || {}).value || "").trim(), pw = $("apass") ? $("apass").value : "";
    authEmail = em;
    if (!em) { setAuthErr("Enter your email.", "aemail"); return; }
    if (authMode === "reset") {
      setAuthBusy(true);
      auth.reset(em).then(function () { authOpen = false; authBusy = false; $("ovMenu").innerHTML = ""; renderNameSheet(); toast("If that email has an account, a reset link is on its way."); }).catch(authFail);
      return;
    }
    if (!pw) { setAuthErr("Enter your password.", "apass"); return; }
    if (authMode === "up" && pw.length < 6) { setAuthErr(AUTH_MSG["weak-password"], "apass"); return; }
    setAuthErr("", ""); setAuthBusy(true);
    if (authMode === "up") auth.emailUp(em, pw).then(function () { authDone("Account created. Your trips are saved to " + em + "."); }).catch(authFail);
    else auth.emailIn(em, pw).then(function () { authSwitched(); }).catch(authFail);
  }
  function googleAuth() {
    if (!auth || authBusy) return;
    setAuthErr("", ""); setAuthBusy(true);
    auth.google().then(function (r) { if (r && r.linked) authDone("Signed in with Google."); else authSwitched(); }).catch(authFail);
  }
  function signOutTap() {
    if (!outArmed) {
      outArmed = true; clearTimeout(outTimer); outTimer = setTimeout(function () { outArmed = false; homeKey = ""; if (view === "home") renderHome(); }, 4000);
      renderHome(); return;
    }
    clearTimeout(outTimer); outArmed = false; toast("Signing out.");
    auth.signOut().catch(fail);
  }


  // ---------- delete account ----------
  var DEL_MSG = { "invalid-credential": "That password is not right.", "wrong-password": "That password is not right.", "permission-denied": "Could not remove some of your data. Reload the page and try again." };
  function renderDel(box) {
    if (box.querySelector("#adelgo")) return;
    var i = auth.info(), owned = trips.filter(function (t) { return t.ownerId === me.id; }), google = i.provider === "google";
    var h = '<div class="scrim" data-a="adelclose"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dh"><h3 id="dh" style="font-size:22px;padding:0 6px;font-weight:400">Delete your account?</h3><p class="meta" style="padding:0 6px 4px">This cannot be undone.</p>' +
      '<ul class="dlist"><li>Your sign-in and your list of trips are removed.</li><li>You leave every trip. Items you were bringing become unclaimed, and your notes and reminders are removed.</li><li>Expenses and plan stops you added stay, so the group\'s totals and plans still add up.</li></ul>';
    if (owned.length) h += '<label class="chk"><input type="checkbox" id="adelown"><span>Also delete the ' + owned.length + (owned.length === 1 ? " trip" : " trips") + ' I created. Friends lose access to ' + (owned.length === 1 ? "it" : "them") + '.</span></label>';
    if (!google) h += '<label class="lbl" for="adelpw">Type your password to confirm</label><input id="adelpw" class="in" type="password" autocomplete="current-password" maxlength="100">';
    h += '<p class="aerr" id="adelerr" role="alert" hidden></p><button type="button" class="btn armed lg" data-a="adelgo" id="adelgo" style="margin-top:6px">' + (google ? "Confirm with Google and delete" : "Delete my account") + '</button><button type="button" class="btn out" data-a="adelclose" id="adelcancel" style="height:52px;margin-top:2px">Keep my account</button></div>';
    box.innerHTML = h;
  }
  function closeDel() { if (delBusy) return; delOpen = false; $("ovMenu").innerHTML = ""; renderNameSheet(); }
  function setDelErr(msg, fid) {
    var el = $("adelerr"); if (!el) return;
    el.textContent = msg || ""; el.hidden = !msg;
    var f = $("adelpw"); if (f) f.classList.toggle("err", !!msg && fid === "adelpw");
    if (msg && fid && $(fid)) $(fid).focus();
  }
  function setDelBusy(on) {
    delBusy = on;
    var b = $("adelgo"), c = $("adelcancel");
    if (b) { b.disabled = on; if (on) { b.setAttribute("data-t", b.textContent); b.textContent = "Deleting"; } else if (b.getAttribute("data-t")) b.textContent = b.getAttribute("data-t"); }
    if (c) c.disabled = on;
  }
  function submitDelete() {
    if (!auth || delBusy) return;
    var i = auth.info(), pw = $("adelpw") ? $("adelpw").value : "";
    if (i.provider !== "google" && !pw) { setDelErr("Enter your password to confirm.", "adelpw"); return; }
    var own = !!($("adelown") && $("adelown").checked);
    setDelErr("", ""); setDelBusy(true);
    auth.deleteAccount({ password: pw, deleteOwned: own }).then(function () { toast("Your account was deleted."); }).catch(function (e) {
      setDelBusy(false);
      var c = String((e && e.code) || "").replace(/^(auth|firestore)\//, "");
      try { console.warn("Packlobby delete failed:", c, e && e.message); } catch (x) {}
      if (AUTH_QUIET[c]) return;
      setDelErr(DEL_MSG[c] || AUTH_MSG[c] || ("Could not delete the account. Try again." + (c ? " (" + c + ")" : "")), "");
    });
  }

  // ---------- create ----------
  function showCreate() {
    if (!myName()) { toast("Add your name first, so friends know who you are."); var f = $("fname"); if (f) f.focus(); return; }
    view = "create"; newC = { name: "", type: "city", nights: 5, climate: "mild", intl: false, laundry: false, camera: false };
    $("home").hidden = true; $("trip").hidden = true; $("create").hidden = false;
    $("createBack").innerHTML = ic("back", 18, 2);
    renderCtl($("newCtl"), newC, !canWrite);
    $("createGo").disabled = !canWrite;
    window.scrollTo(0, 0);
  }

  // ---------- navigation ----------
  function stopTrip() {
    unsubs.forEach(function (u) { try { u(); } catch (e) {} }); unsubs = [];
    members = {}; items = {}; expenses = {}; notes = {}; reminders = {}; plan = {}; planLoaded = false; planDenied = false; planDay = 1; planCat = "all"; planSheet = null; exPlan = true; exNote = true; clearTimeout(planTimer); $("ovPlan").innerHTML = "";
    notesLoaded = remLoaded = memLoaded = itemsLoaded = expLoaded = false;
    clearInterval(dueTimer); dueTimer = null; $("ovPop").innerHTML = ""; $("ovMenu").innerHTML = ""; shownRem = null;
    editingExp = null; draft = null; tripDoc = null; joinedWritten = false; menuOpen = false; delArmed = false; clearTimeout(delTimer);
    expanded = null; copyFb = false; showInvBox = false; detC = null; clearTimeout(skelTimer); skelTimer = null; $("skel").hidden = true;
    hdrKey = ""; $("fbslot").innerHTML = ""; $("invslot").innerHTML = ""; toolsKey = ""; query = ""; catSel = "all"; whoSel = "all"; expFormOpen = false;
  }
  function showHome() {
    view = "home"; cur = null; stopTrip();
    $("home").hidden = false; $("trip").hidden = true; $("create").hidden = true;
    homeKey = ""; renderHome(); window.scrollTo(0, 0);
  }
  function setTab(t) {
    tab = t; expanded = null; showInvBox = false; window.scrollTo(0, 0); lastMode = "";
    if (t === "details") syncDet();
    renderTrip();
  }
  function snap(coll, assign, flagSet) {
    return db.collection(tripPath() + "/" + coll).onSnapshot(function (snap) {
      var next = {};
      snap.docs.forEach(function (d) { next[d.id] = d.data() || {}; });
      assign(next);
    }, fail);
  }
  function openTrip(id) {
    stopTrip();
    cur = id; view = "trip"; tab = "list"; lastMode = "";
    tripDoc = trips.filter(function (t) { return t.id === id; })[0] || null;
    if (!tripDoc) { showHome(); return; }
    $("home").hidden = true; $("create").hidden = true; $("trip").hidden = false;
    syncDet(); window.scrollTo(0, 0);
    unsubs.push(db.collection(tripPath() + "/members").onSnapshot(function (snap) {
      var nextM = {}; snap.docs.forEach(function (d) { nextM[d.id] = d.data() || {}; });
      var same = JSON.stringify(nextM) === JSON.stringify(members) && memLoaded;
      members = nextM; memLoaded = true;
      if (!members[me.id] && !joinedWritten && canWrite) { joinedWritten = true; var tp = tripPath(), tries = 0; (function put() { db.doc(tp + "/members/" + me.id).set({ joinedAt: Date.now(), name: myName() }).catch(function (er) { if (tries++ < 3 && cur && tripPath() === tp) setTimeout(put, 1200); else fail(er); }); })(); }
      if (members[me.id] && myName() && members[me.id].name !== myName() && canWrite) db.doc(tripPath() + "/members/" + me.id).update({ name: myName() }).catch(function () {});
      if (!same) renderTrip();
    }, fail));
    unsubs.push(db.collection(tripPath() + "/items").onSnapshot(function (snap) {
      var n = {}; snap.docs.forEach(function (d) { n[d.id] = d.data() || {}; });
      var same = JSON.stringify(n) === JSON.stringify(items) && itemsLoaded; items = n; itemsLoaded = true; if (!same) renderTrip();
    }, fail));
    unsubs.push(db.collection(tripPath() + "/expenses").onSnapshot(function (snap) {
      var n = {}; snap.docs.forEach(function (d) { n[d.id] = d.data() || {}; });
      var same = JSON.stringify(n) === JSON.stringify(expenses) && expLoaded; expenses = n; expLoaded = true; if (!same) renderTrip();
    }, fail));
    unsubs.push(db.collection(tripPath() + "/notes").onSnapshot(function (snap) {
      var n = {}; snap.docs.forEach(function (d) { n[d.id] = d.data() || {}; });
      var same = JSON.stringify(n) === JSON.stringify(notes) && notesLoaded; notes = n; notesLoaded = true; if (!same) renderTrip();
    }, fail));
    unsubs.push(db.collection(tripPath() + "/itinerary").onSnapshot(function (snap) {
      var n = {}; snap.docs.forEach(function (d) { n[d.id] = d.data() || {}; });
      var same = JSON.stringify(n) === JSON.stringify(plan) && planLoaded && !planDenied; plan = n; planLoaded = true; planDenied = false; if (!same) renderTrip();
    }, function (e) {
      // Until the new Firebase rules are published the plan is refused: say so in the Plan tab instead of a scary toast.
      if (/permission/.test(String((e && e.code) || ""))) { planLoaded = true; planDenied = true; renderTrip(); } else fail(e);
    }));
    unsubs.push(db.collection(tripPath() + "/reminders").onSnapshot(function (snap) {
      var n = {}; snap.docs.forEach(function (d) { n[d.id] = d.data() || {}; });
      var same = JSON.stringify(n) === JSON.stringify(reminders) && remLoaded; reminders = n; remLoaded = true; if (!same) renderTrip();
    }, fail));
    clearInterval(dueTimer); dueTimer = setInterval(function () { checkDue(); if (tab === "alerts") renderReminders(); }, 5000);
    renderTrip();
  }

  // ---------- joining ----------
  async function handleJoin() {
    var m = /^#join=([A-Za-z0-9]{10,40})$/.exec(location.hash || "");
    if (!m) return;
    var id = m[1];
    try { history.replaceState(null, "", location.href.split("#")[0]); } catch (e) {}
    if (!myName()) { pendingJoin = id; if (view !== "home") showHome(); else renderNameSheet(); return; }
    return doJoin(id);
  }
  async function doJoin(id) {
    if (!joinTrip) { toast("Could not join. Reload and try again."); return; }
    try { await joinTrip(id); } catch (e) { toast("That invite link is not valid, or the trip was deleted."); return; }
    var tries = 0;
    (function wait() {
      if (trips.some(function (t) { return t.id === id; })) { openTrip(id); toast("You joined the trip."); }
      else if (tries++ < 40) setTimeout(wait, 200);
      else toast("Joined, but the trip is slow to load. Check Your trips.");
    })();
  }

  // ---------- events ----------
  function saveExp(k) {
    var what = draft.what.replace(/\s+/g, " ").trim().slice(0, 60), amt = parseAmount(draft.amount);
    if (!what) { draft.err = "Write what it was for."; renderExpenses(); return; }
    if (amt === null) { draft.err = "Enter an amount above 0, like 250 or 99.50."; renderExpenses(); return; }
    var c = expenses[k]; if (!c) { editingExp = null; draft = null; renderTrip(); return; }
    db.doc(tripPath() + "/expenses/" + k).set(Object.assign({}, c, { what: what, amount: amt, paidBy: draft.paidBy })).then(function () {
      editingExp = null; draft = null; toast("Expense updated."); renderTrip();
    }).catch(fail);
  }

  // ---------- plan: add, edit, tick, add a day ----------
  function openPlan(id) {
    if (!canWrite) { toast("You can look but not edit."); return; }
    var s = id ? stopList().filter(function (x) { return x.id === id; })[0] : null;
    if (id && !s) return;
    planSheet = { id: id || null, armed: false, v: s ? { cat: s.cat, title: s.title, day: s.day, time: s.time, place: s.place, map: s.map, note: s.note } : { cat: planCat !== "all" ? planCat : "act", title: "", day: planDay, time: "", place: "", map: "", note: "" } };
    $("toast").hidden = true; renderPlanSheet(true);
    if (!id) setTimeout(function () { var t = $("ptitle"); if (t) t.focus(); }, 60);
  }
  function closePlan() { planSheet = null; clearTimeout(planTimer); renderPlanSheet(); renderPlan(); }
  function planErr(msg, fid) { var e = $("perr"); if (!e) return; e.textContent = msg || ""; e.hidden = !msg; if (msg && fid && $(fid)) $(fid).focus(); }
  function savePlan() {
    if (!planSheet) return;
    if (!canWrite) { toast("You can look but not edit."); return; }
    var clean = function (id, n) { return String($(id).value || "").replace(/\s+/g, " ").trim().slice(0, n); };
    var title = clean("ptitle", 80);
    if (!title) { planErr("Give the stop a name.", "ptitle"); return; }
    var tm = $("ptime").value; if (!/^\d\d:\d\d$/.test(tm)) tm = "";
    var raw = String($("pmap").value || "").trim(), map = "";
    if (raw) {
      map = extractUrl(raw);
      if (!map || !validMapUrl(map)) { planErr("That does not look like a Google Maps link. In Google Maps, tap Share, then Copy link.", "pmap"); return; }
    }
    var day = Math.floor(+$("pday").value); if (!isFinite(day) || day < 0 || day > 61) day = 0;
    var isNew = !planSheet.id;
    if (isNew && stopList().length >= 300) { planErr("You can add up to 300 stops.", ""); return; }
    var data = { title: title, cat: planSheet.v.cat, day: day, time: tm, place: clean("pplace", 80), note: clean("pnote", 200), map: map };
    var id = planSheet.id || ("p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)), ref = db.doc(tripPath() + "/itinerary/" + id);
    var w = isNew ? ref.set(Object.assign({}, data, { done: false, by: me.id, addedAt: Date.now() })) : ref.update(data);
    closePlan(); planDay = day; planCat = "all"; planScroll = true; renderPlan();
    w.then(function () { toast(isNew ? "Stop added." : "Stop saved."); }).catch(fail);
  }
  function syncPdel() { var b = $("pdel"); if (b && planSheet) { b.classList.toggle("armed", planSheet.armed); b.textContent = planSheet.armed ? "Tap again to delete" : "Delete stop"; } }
  function delPlan() {
    if (!planSheet || !planSheet.id) return;
    if (!planSheet.armed) { planSheet.armed = true; syncPdel(); clearTimeout(planTimer); planTimer = setTimeout(function () { if (planSheet) { planSheet.armed = false; syncPdel(); } }, 4000); return; }
    var id = planSheet.id; closePlan();
    db.doc(tripPath() + "/itinerary/" + id).delete().then(function () { toast("Stop deleted."); }).catch(fail);
  }
  function tickStop(id) {
    if (!canWrite) { toast("You can look but not edit."); return; }
    var s = plan[id]; if (!s) return;
    db.doc(tripPath() + "/itinerary/" + id).update({ done: s.done !== true }).catch(fail);
  }
  function addDay() {
    if (!canWrite) { toast("You can look but not edit."); return; }
    var n = dayCount(); if (n >= 61) { toast("That is the most days a trip can have."); return; }
    db.doc(tripPath() + "/itinerary/_days").set({ count: n + 1, by: me.id }).then(function () { planDay = n + 1; planScroll = true; renderPlan(); toast("Day " + (n + 1) + " added."); }).catch(fail);
  }

  function twoTap(kind, k) {
    var coll = kind === "n" ? "notes" : kind === "r" ? "reminders" : "expenses";
    var msg = kind === "n" ? "Note deleted." : kind === "r" ? "Reminder deleted." : "Expense deleted.";
    var arm = kind === "n" ? noteArmed : kind === "r" ? remArmed : armedDel;
    if (arm !== k) {
      if (kind === "n") { noteArmed = k; clearTimeout(noteTimer); noteTimer = setTimeout(function () { noteArmed = null; renderNotes(); }, 5000); }
      else if (kind === "r") { remArmed = k; clearTimeout(remTimer); remTimer = setTimeout(function () { remArmed = null; renderReminders(); }, 5000); }
      else { armedDel = k; clearTimeout(armedTimer); armedTimer = setTimeout(function () { armedDel = null; renderExpenses(); }, 5000); }
      renderTrip(); return;
    }
    if (kind === "n") { noteArmed = null; clearTimeout(noteTimer); } else if (kind === "r") { remArmed = null; clearTimeout(remTimer); } else { armedDel = null; clearTimeout(armedTimer); }
    db.doc(tripPath() + "/" + coll + "/" + k).delete().then(function () { toast(msg); }).catch(fail);
  }
  function deleteTrip() {
    var id = cur, p = [];
    ["items", "members", "expenses", "notes", "reminders", "itinerary"].forEach(function (c) {
      var m = { items: items, members: members, expenses: expenses, notes: notes, reminders: reminders, itinerary: plan }[c];
      Object.keys(m).forEach(function (k) { p.push(db.doc("trips/" + id + "/" + c + "/" + k).delete()); });
    });
    Promise.all(p).then(function () { return db.doc("trips/" + id).delete(); }).then(function () { showHome(); toast("Trip deleted."); }).catch(fail);
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]"); if (!b) return;
    var a = b.getAttribute("data-a"), id = b.getAttribute("data-id"), v = b.getAttribute("data-v"), it;
    if (a === "ctype" || a === "cclim" || a === "cnm" || a === "cnp" || a === "ctog") return onCtl(e);
    switch (a) {
      case "back": showHome(); break;
      case "createBack": showHome(); break;
      case "open": openTrip(id); break;
      case "newtrip": showCreate(); break;
      case "edname": nameOpen = true; $("ovMenu").innerHTML = ""; renderNameSheet(); break;
      case "nclose": nameOpen = false; $("ovMenu").innerHTML = ""; break;
      case "nsave": saveName($("nname").value); break;
      case "fsave": saveName($("fname").value); break;
      case "jsave": saveName($("jname").value); break;
      case "alogin": openAuth(v); break;
      case "aclose": closeAuth(); break;
      case "amode": var ae = $("aemail"); if (ae) authEmail = ae.value.trim(); authMode = v; $("ovMenu").innerHTML = ""; renderNameSheet(); break;
      case "agoogle": googleAuth(); break;
      case "asubmit": submitAuth(); break;
      case "aout": signOutTap(); break;
      case "instgo": installGo(); break;
      case "instx": installHide(); break;
      case "adel": delOpen = true; delBusy = false; $("toast").hidden = true; $("ovMenu").innerHTML = ""; renderNameSheet(); break;
      case "adelclose": closeDel(); break;
      case "adelgo": submitDelete(); break;
      case "invite": copyInvite(); break;
      case "invcopy": copyInvite(); break;
      case "menu": $("toast").hidden = true; menuOpen = true; delArmed = false; renderMenu(); setTimeout(function () { var c = $("menuClose"); if (c) c.focus(); }, 20); break;
      case "menuClose": menuOpen = false; delArmed = false; clearTimeout(delTimer); renderMenu(); break;
      case "mDetails": menuOpen = false; setTab("details"); break;
      case "mCopy": menuOpen = false; renderMenu(); doCopy(); break;
      case "mClear":
        var mine = Object.keys(items).filter(function (k) { return items[k].assignee === me.id && items[k].packed; });
        mine.forEach(function (k) { writeItem(k, { packed: false, packedQty: 0 }); });
        toast(mine.length ? "Your items are unpacked." : "You have nothing ticked."); menuOpen = false; renderMenu(); break;
      case "mRestore": Object.keys(items).forEach(function (k) { if (items[k].removed) writeItem(k, { removed: false }); }); toast("Removed items restored."); menuOpen = false; renderMenu(); break;
      case "mDelete":
        if (!delArmed) { delArmed = true; renderMenu(); clearTimeout(delTimer); delTimer = setTimeout(function () { delArmed = false; renderMenu(); }, 4000); var d = $("deltrip"); if (d) d.focus(); }
        else { clearTimeout(delTimer); delArmed = false; menuOpen = false; renderMenu(); deleteTrip(); }
        break;
      case "tab": setTab(v); break;
      case "tick": it = findItem(id); if (it && canWrite) { var on = !isPacked(it); tick(it, on); announce(it.name + (on ? " packed." : " unpacked.")); } break;
      case "toggle": expanded = expanded === id ? null : id; renderList(); break;
      case "av": it = findItem(id); if (!it) break; if (!it.st.assignee && canWrite) { assign(it, me.id); toast("You are bringing " + it.name + "."); } else { expanded = expanded === id ? null : id; renderList(); } break;
      case "yes": it = findItem(id); if (it) writeItem(it.id, { status: "taking" }); break;
      case "no": it = findItem(id); if (it) assign(it, ""); break;
      case "qm": it = findItem(id); if (it) setQty(it, (it.qty || 1) - 1); break;
      case "qp": it = findItem(id); if (it) setQty(it, (it.qty || 1) + 1); break;
      case "rm": it = findItem(id); if (it) removeItem(it); break;
      case "pick": it = findItem(id); if (it) { assign(it, v); announce(it.name + ": " + (v === "" ? "nobody yet" : v === me.id ? "you" : "asked " + nmOf(v)) + "."); } break;
      case "cat": catSel = v; toolsKey = ""; renderTrip(); break;
      case "pday": planDay = parseInt(v, 10) || 0; planScroll = true; renderPlan(); break;
      case "pcat": planCat = v; renderPlan(); break;
      case "padday": addDay(); break;
      case "padd": case "plex": exPlan = false; openPlan(null); break;
      case "pedit": openPlan(id); break;
      case "ptick": tickStop(id); break;
      case "pc": if (planSheet) { planSheet.v.cat = v; var cb = $("ovPlan").querySelectorAll(".cgrid button"); for (var ci = 0; ci < cb.length; ci++) { var on = cb[ci].getAttribute("data-v") === v; cb[ci].classList.toggle("on", on); cb[ci].setAttribute("aria-pressed", on ? "true" : "false"); } } break;
      case "psave": savePlan(); break;
      case "pdel": delPlan(); break;
      case "pclose": closePlan(); break;
      case "nex": exNote = false; renderNotes(); $("notetext").focus(); break;
      case "who": whoSel = v; renderWho(); break;
      case "copy": doCopy(); break;
      case "fbclose": copyFb = false; renderFb(); break;
      case "expquick": openExpForm(); break;
      case "eedit": var ex = expenses[id]; if (ex) { editingExp = id; draft = { what: String(ex.what || ""), amount: String(ex.amount), paidBy: ex.paidBy || me.id, err: "" }; renderExpenses(); var w = $("ew-" + id); if (w) w.focus(); } break;
      case "esave": saveExp(id); break;
      case "ecancel": editingExp = null; draft = null; renderExpenses(); break;
      case "edel": twoTap("e", id); break;
      case "ndel": twoTap("n", id); break;
      case "rdel": twoTap("r", id); break;
      case "gotit": dismiss(id); shownRem = null; $("ovPop").innerHTML = ""; checkDue(); break;
    }
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute && e.target.getAttribute("data-a") === "toggle") { e.preventDefault(); e.target.click(); }
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute && /^(plex|nex)$/.test(e.target.getAttribute("data-a") || "")) { e.preventDefault(); e.target.click(); }
    if (e.key === "Escape") { if (planSheet) closePlan(); else if (delOpen) closeDel(); else if (authOpen) closeAuth(); else if (menuOpen) { menuOpen = false; delArmed = false; renderMenu(); } else if (nameOpen) { nameOpen = false; $("ovMenu").innerHTML = ""; } }
    if (e.key === "Enter" && e.target.id && /^(aemail|apass)$/.test(e.target.id)) { e.preventDefault(); submitAuth(); return; }
    if (e.key === "Enter" && e.target.id && /^(ptitle|pplace|pmap|pnote|ptime)$/.test(e.target.id)) { e.preventDefault(); savePlan(); return; }
    if (e.key === "Enter" && e.target.id === "adelpw") { e.preventDefault(); submitDelete(); return; }
    if (e.key === "Enter" && e.target.id && /^(fname|jname|nname)$/.test(e.target.id)) { e.preventDefault(); saveName(e.target.value); }
  });
  document.addEventListener("input", function (e) {
    var t = e.target, a = t.getAttribute && t.getAttribute("data-a");
    if (t.id === "q") { query = t.value; renderList(); return; }
    if (t.classList && t.classList.contains("cname")) return onCtlInput(e);
    if (draft && a === "dw") draft.what = t.value; else if (draft && a === "da") draft.amount = t.value; else if (draft && a === "dp") draft.paidBy = t.value;
    if (t.id === "expamt" || t.id === "expwhat") { if (!$("experr").hidden) setExpErr(""); }
    if (draft && draft.err && (a === "da" || a === "dw")) { draft.err = ""; renderExpenses(); var ne = $(a === "da" ? "ea-" + editingExp : "ew-" + editingExp); if (ne) { ne.focus(); var l = ne.value.length; try { ne.setSelectionRange(l, l); } catch (x) {} } }
    if (t.id === "notetext") $("notecount").textContent = (500 - t.value.length) + " characters left.";
  });
  document.addEventListener("change", function (e) { var t = e.target; if (draft && t.getAttribute && t.getAttribute("data-a") === "dp") draft.paidBy = t.value; });
  document.addEventListener("focusin", function (e) { if (e.target.id === "notetext" && exNote) { exNote = false; renderNotes(); } if (e.target.id === "expwhat" && $("expform").classList.contains("compact")) openExpForm(true); });
  function openExpForm(keep) { expFormOpen = true; $("expform").classList.remove("compact"); if (!keep) { var w = $("expwhat"); w.focus(); } }

  $("createGo").addEventListener("click", function () {
    if (!canWrite) { toast("You can look but not create trips."); return; }
    if ($("createGo").disabled) return;
    $("createGo").disabled = true;
    var s = { type: newC.type, nights: newC.nights, climate: newC.climate, intl: newC.intl, laundry: newC.laundry, camera: newC.camera };
    var name = newC.name.replace(/\s+/g, " ").trim().slice(0, 40) || "My trip";
    var ref = db.collection("trips").doc();
    ref.set({ name: name, ownerId: me.id, settings: s, createdAt: Date.now() }).then(function () {
      var tryOpen = function (n) {
        if (trips.some(function (t) { return t.id === ref.id; })) openTrip(ref.id);
        else if (n > 0) setTimeout(function () { tryOpen(n - 1); }, 150);
      };
      tryOpen(20);
      setTimeout(function () { $("createGo").disabled = !canWrite; }, 600);
    }).catch(function (e) { $("createGo").disabled = !canWrite; fail(e); });
  });
  $("createBack").addEventListener("click", showHome);

  $("addform").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("newitem"), name = input.value.replace(/\s+/g, " ").trim();
    if (!name) { toast("Type an item name first."); input.focus(); return; }
    var customs = Object.keys(items).filter(function (k) { return items[k].custom && !items[k].removed; }).length;
    if (customs >= 40) { toast("You can add up to 40 extra items."); return; }
    if (!canWrite) { toast("You can look but not edit."); return; }
    var id = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    var qn = Math.max(1, Math.min(99, parseInt($("newqty").value, 10) || 1));
    var cat = GROUPS.indexOf($("newcat").value) === -1 ? "Other" : $("newcat").value;
    writeItem(id, { custom: true, group: cat, name: name.slice(0, 60), by: me.id, addedAt: Date.now(), assignee: null, status: null, packed: false, packedQty: 0, qty: qn });
    input.value = ""; $("newqty").value = "1"; input.focus();
    toast("Added " + name + (qn > 1 ? " ×" + qn : "") + " to " + cat + ".");
  });
  $("expform").addEventListener("submit", function (e) {
    e.preventDefault();
    if ($("expform").classList.contains("compact")) { openExpForm(); return; }
    if (!canWrite) { setExpErr("You can look but not edit."); return; }
    var what = $("expwhat").value.replace(/\s+/g, " ").trim().slice(0, 60), amt = parseAmount($("expamt").value);
    if (!what) { setExpErr("Write what it was for."); $("expwhat").focus(); return; }
    if (amt === null) { setExpErr("Enter an amount above 0, like 250 or 99.50."); $("expamt").focus(); return; }
    if (expList().length >= 200) { setExpErr("You can add up to 200 expenses."); return; }
    setExpErr("");
    var id = "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), payer = $("exppaid").value || me.id;
    db.doc(tripPath() + "/expenses/" + id).set({ what: what, amount: amt, paidBy: payer, by: me.id, addedAt: Date.now() })
      .then(function () { $("expwhat").value = ""; $("expamt").value = ""; expFormOpen = false; renderExpenses(); toast("Added " + what + "."); }).catch(fail);
  });
  $("noteform").addEventListener("submit", function (e) {
    e.preventDefault();
    var t = $("notetext").value.replace(/\r/g, "").trim().slice(0, 500);
    if (!t) { toast("Write a note first."); $("notetext").focus(); return; }
    if (!canWrite) { toast("You can look but not edit."); return; }
    if (Object.keys(notes).length >= 100) { toast("You can post up to 100 notes."); return; }
    var id = "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    db.doc(tripPath() + "/notes/" + id).set({ text: t, by: me.id, addedAt: Date.now() }).then(function () { toast("Note posted."); }).catch(fail);
    $("notetext").value = ""; $("notecount").textContent = "500 characters left."; $("notetext").focus();
  });
  $("remform").addEventListener("submit", function (e) {
    e.preventDefault();
    var t = $("remtext").value.replace(/\s+/g, " ").trim().slice(0, 100), v = $("remat").value, at = v ? new Date(v).getTime() : NaN;
    if (!t) { toast("Write what to be reminded about."); $("remtext").focus(); return; }
    if (!isFinite(at)) { toast("Pick a date and time."); $("remat").focus(); return; }
    if (at <= Date.now()) { toast("That time has already passed. Pick a time in the future."); $("remat").focus(); return; }
    if (!canWrite) { toast("You can look but not edit."); return; }
    if (Object.keys(reminders).length >= 50) { toast("You can set up to 50 reminders."); return; }
    var id = "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    db.doc(tripPath() + "/reminders/" + id).set({ text: t, at: at, by: me.id, addedAt: Date.now() }).then(function () { toast("Reminder set for " + fmtWhen(at) + "."); }).catch(fail);
    $("remtext").value = ""; $("remat").value = "";
  });
  window.addEventListener("hashchange", function () { handleJoin(); });
  GROUPS.forEach(function (g) { var o = document.createElement("option"); o.value = g; o.textContent = g; $("newcat").appendChild(o); });
  $("newcat").value = "Other";
  document.addEventListener("input", function (e) { var t = e.target; if (t.id === "newcat") return; });

  // ---------- start ----------
  async function init() {
    try { var st = await window.PLFB.start(window.PL_CONFIG); db = st.db; user = st.user; joinTrip = st.join; auth = st.auth || null; } catch (e) { db = null; }
    shared = !!db;
    if (!db) db = memDb();
    if (user) {
      try {
        var m = await user.me(); if (m && m.id) me.id = m.id; else if (shared) { canWrite = false; noId = true; }
        var cw = await user.can("data.write"); if (cw === false) canWrite = false;
      } catch (e) {}
    }
    if (auth && !myName()) { var ai = auth.info(); if (!ai.guest && ai.name) setMyName(firstName(ai.name)); }
    if (location.hash === "#test") window.__pl = { db: db, me: me };
    db.collection("trips").onSnapshot(function (snap) {
      trips = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data() || {}); });
      if (view === "home") renderHome();
      else if (view === "trip") {
        var t = trips.filter(function (x) { return x.id === cur; })[0];
        if (!t) { showHome(); toast("That trip was deleted."); }
        else { var same = JSON.stringify(t) === JSON.stringify(tripDoc); tripDoc = t; if (!same) { syncDet(); renderTrip(); } }
      }
    }, function () { toast("Could not load trips."); });
    showHome();
    handleJoin();
  }
  init();
})();
