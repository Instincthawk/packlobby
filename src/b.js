
  // ---------- controls (create + trip details) ----------
  function ctlHTML(c, locked) {
    var d = locked ? " disabled" : "";
    var h = '<div style="display:flex;flex-direction:column;gap:16px">';
    if (locked) h += '<p class="meta4" style="color:#111;padding-left:4px">Only the person who made the trip can change these details.</p>';
    h += '<div class="fld" style="gap:8px"><label class="lbl" for="cname-' + (locked ? "d" : "n") + '" style="padding-left:4px">Trip name</label><div class="namefield"><input class="cname" id="cname-' + (locked ? "d" : "n") + '" type="text" maxlength="40" placeholder="Goa with the gang" autocomplete="off"' + (locked ? " readonly" : "") + '></div></div>';
    h += '<div class="fld" style="gap:8px"><span class="lbl" style="padding-left:4px">Trip type</span><div class="chips">';
    ["beach", "trek", "road", "city", "work"].forEach(function (t) { h += '<button type="button" class="chip' + (c.type === t ? " on" : "") + '" data-a="ctype" data-v="' + t + '" aria-pressed="' + (c.type === t) + '"' + d + ">" + TYPE_LABEL[t] + "</button>"; });
    h += "</div></div>";
    h += '<div class="stepper3"><div style="display:flex;flex-direction:column"><span style="font-size:16px">' + c.nights + (c.nights === 1 ? " night" : " nights") + '</span><span class="meta4">Nights away, 1 to 60</span></div><div style="display:flex;gap:6px"><button type="button" class="b" data-a="cnm" aria-label="Fewer nights"' + (locked || c.nights <= 1 ? " disabled" : "") + '>−</button><button type="button" class="b k" data-a="cnp" aria-label="More nights"' + (locked || c.nights >= 60 ? " disabled" : "") + ">+</button></div></div>";
    h += '<div class="fld" style="gap:8px"><span class="lbl" style="padding-left:4px">Weather</span><div class="chips eq">';
    ["hot", "mild", "cold", "wet"].forEach(function (t) { h += '<button type="button" class="chip' + (c.climate === t ? " on" : "") + '" data-a="cclim" data-v="' + t + '" aria-pressed="' + (c.climate === t) + '"' + d + ">" + CLIM_LABEL[t] + "</button>"; });
    h += "</div></div>";
    if (c.type === "beach" && c.climate === "cold") h += '<p class="meta" style="background:var(--accsoft);color:#8A3A1A;border-radius:22px;padding:12px 16px;font-weight:300" role="note">Beach in cold weather is an unusual mix. Sandals are left out, but swimwear and a sun hat stay in. Remove anything you don\'t need.</p>';
    h += '<div class="checks">';
    [["intl", "International trip"], ["laundry", "Can do laundry"], ["camera", "Bringing a camera"]].forEach(function (x) {
      h += '<button type="button" role="switch" aria-checked="' + c[x[0]] + '" data-a="ctog" data-v="' + x[0] + '"' + d + "><span>" + x[1] + '</span><span class="sw' + (c[x[0]] ? " on" : "") + '"></span></button>';
    });
    return h + "</div></div>";
  }
  function renderCtl(box, c, locked) {
    var old = box.querySelector("input.cname"), had = old && document.activeElement === old, ss = had ? old.selectionStart : 0;
    box.classList.toggle("locked", !!locked);
    box.innerHTML = ctlHTML(c, locked);
    var nw = box.querySelector("input.cname"); nw.value = c.name;
    if (had) { nw.focus(); try { nw.setSelectionRange(ss, ss); } catch (e) {} }
  }
  function ctlFor(box) { return box.id === "newCtl" ? newC : detC; }
  function ctlChanged(box) {
    var isNew = box.id === "newCtl";
    renderCtl(box, ctlFor(box), !isNew && (!isOwner() || !canWrite));
    if (!isNew) saveTrip();
  }
  function saveTrip() {
    if (view !== "trip" || !isOwner() || !canWrite || !detC) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      var name = detC.name.replace(/\s+/g, " ").trim().slice(0, 40) || (tripDoc && tripDoc.name) || "My trip";
      var s = { type: detC.type, nights: detC.nights, climate: detC.climate, intl: detC.intl, laundry: detC.laundry, camera: detC.camera };
      db.doc(tripPath()).update({ name: name, settings: s }).catch(fail);
    }, 300);
  }
  function onCtl(e) {
    var b = e.target.closest("[data-a]"); if (!b) return;
    var box = b.closest(".ctl"); if (!box) return;
    var c = ctlFor(box), a = b.getAttribute("data-a"), v = b.getAttribute("data-v");
    if (view === "trip" && (!isOwner() || !canWrite)) return;
    if (a === "ctype") c.type = v; else if (a === "cclim") c.climate = v;
    else if (a === "cnm") c.nights = normalizeNights(c.nights - 1); else if (a === "cnp") c.nights = normalizeNights(c.nights + 1);
    else if (a === "ctog") c[v] = !c[v]; else return;
    ctlChanged(box);
  }
  function onCtlInput(e) {
    var t = e.target; if (!t.classList || !t.classList.contains("cname")) return;
    var box = t.closest(".ctl"); ctlFor(box).name = t.value;
    if (box.id !== "newCtl") saveTrip();
  }

  // ---------- trip header + tab bar ----------
  var hdrKey = "";
  function renderHdr() {
    var s = cleanSettings(tripDoc.settings), ph = photoCls(s.type), title = esc(tripDoc.name || "Trip"), sub = esc(tripLabel(s));
    var mids = Object.keys(members); if (mids.indexOf(me.id) === -1) mids.unshift(me.id);
    mids.sort(function (a, b) { return a === me.id ? -1 : b === me.id ? 1 : a < b ? -1 : 1; });
    var stack = mids.slice(0, 5).map(function (id) { return av(id); }).join("");
    var who = mids.map(function (id) { return id === me.id ? (id === tripDoc.ownerId ? "You (owner)" : "You") : nmOf(id) + (id === tripDoc.ownerId ? " (owner)" : ""); }).join(", ");
    var h = '<div id="heroW" class="hero ' + ph + '">' +
      '<div class="top"><button type="button" class="gb glass" data-a="back" aria-label="Back to your trips">' + ic("back", 18, 2, "#fff") + '</button><span style="flex:1"></span>' +
      '<button type="button" class="gp glass" data-a="invite">Copy invite link</button><button type="button" class="gd glass" data-a="menu" aria-label="Trip actions">···</button></div>' +
      '<div><h2>' + title + '</h2><span class="sub">' + sub + '</span><div class="ppl" id="ppl"><div class="stk" id="people">' + stack + '</div><span>' + esc(who) + "</span></div></div></div>" +
      '<div id="slimW" class="slim" hidden><button type="button" class="circ back" data-a="back" aria-label="Back to your trips">' + ic("back", 18, 2, "#111") + '</button><span class="th pho ' + ph + '"></span><div class="tt"><b>' + title + '</b><span class="meta4">' + sub + '</span></div>' +
      '<button type="button" class="circ o" data-a="invite" aria-label="Copy invite link">' + ic("adduser", 17, 1.8, "#111") + '</button><button type="button" class="circ" data-a="menu" aria-label="Trip actions" style="font-size:18px;line-height:1">···</button></div>';
    var hk = h; if (hk === hdrKey && $("heroW")) { updateHdr(); return; }
    hdrKey = hk; $("hdr").innerHTML = h; lastMode = "";
    updateHdr(true);
  }
  var lastMode = "";
  function updateHdr(force) {
    if (view !== "trip") return;
    var y = Math.max(0, window.pageYOffset || 0), isList = tab === "list";
    var inset = 0;
    var hh = isList ? Math.max(0, 240 - y) : 0;
    var mode = !isList || hh < 110 ? "slim" : hh < 200 ? "mid" : "full";
    var hero = $("heroW"), slim = $("slimW"); if (!hero) return;
    if (mode !== lastMode || force) {
      lastMode = mode;
      hero.hidden = mode === "slim"; slim.hidden = mode !== "slim";
      hero.classList.toggle("mid", mode === "mid");
      $("ppl").hidden = mode !== "full";
      $("hdr").classList.toggle("slimmed", mode === "slim");
    }
    if (mode !== "slim") hero.style.height = Math.max(hh, 110) + "px";
    var sp = $("hdrsp"), want = isList ? 254 : 66;
    if (sp.getAttribute("data-h") !== String(want)) { sp.setAttribute("data-h", String(want)); sp.style.height = want + "px"; }
  }
  window.addEventListener("scroll", function () { updateHdr(); }, { passive: true });

  var TABS = [["list", "List", "list"], ["who", "Who", "who"], ["money", "Money", "money"], ["plan", "Plan", "plan"], ["notes", "Notes", "notes"], ["alerts", "Alerts", "alerts"]];
  function renderTabbar() {
    $("tabbar").innerHTML = TABS.map(function (t) {
      var on = tab === t[0] || (tab === "details" && t[0] === "list");
      return '<button type="button" data-a="tab" data-v="' + t[0] + '" class="' + (on ? "on" : "") + '" aria-current="' + (on ? "page" : "false") + '">' + ic(t[2], 20, 1.6) + "<span>" + t[1] + "</span></button>";
    }).join("");
  }

  // ---------- trip rendering ----------
  async function renderTrip() {
    if (!tripDoc || view !== "trip") return;
    var tok = ++rtok;
    var data = build(); flat = [];
    data.forEach(function (g) { g.items.forEach(function (it) { flat.push(it); }); });
    var idSet = {}; idSet[me.id] = 1;
    Object.keys(members).forEach(function (k) { idSet[k] = 1; });
    Object.keys(expenses).forEach(function (k) { if (expenses[k].paidBy) idSet[expenses[k].paidBy] = 1; });
    Object.keys(notes).forEach(function (k) { if (notes[k].by) idSet[notes[k].by] = 1; });
    Object.keys(plan).forEach(function (k) { if (plan[k] && plan[k].by) idSet[plan[k].by] = 1; });
    Object.keys(reminders).forEach(function (k) { if (reminders[k].by) idSet[reminders[k].by] = 1; });
    flat.forEach(function (it) { if (it.st.assignee) idSet[it.st.assignee] = 1; if (it.st.from) idSet[it.st.from] = 1; });
    var nm = names(Object.keys(idSet));
    if (tok !== rtok) return;
    nameCache = nm;

    var loaded = memLoaded && itemsLoaded;
    if (!loaded) {
      if (!skelTimer) skelTimer = setTimeout(function () { skelTimer = null; if (!(memLoaded && itemsLoaded) && view === "trip") $("skel").hidden = false; }, 300);
    } else { clearTimeout(skelTimer); skelTimer = null; $("skel").hidden = true; }
    ["vList", "vWho", "vMoney", "vPlan", "vNotes", "vAlerts", "vDetails"].forEach(function (id) { $(id).hidden = true; });
    $("tbanners").hidden = !loaded; $("invslot").hidden = !loaded;
    if (loaded) $({ list: "vList", who: "vWho", money: "vMoney", plan: "vPlan", notes: "vNotes", alerts: "vAlerts", details: "vDetails" }[tab]).hidden = false;
    $("hdr").hidden = false;
    $("tripBody").classList.toggle("hold", !loaded);

    renderHdr(); renderTabbar();
    renderBanners($("tbanners"));
    renderInv();
    renderProg(data);
    renderTools(data);
    renderList(data);
    renderWho();
    renderExpenses();
    renderPlan();
    renderNotes();
    renderReminders();
    renderDetails();
    renderFb();
    exportText(data);
    checkDue(nm);
    renderMenu();
  }

  function renderBanners(box) {
    var h = "";
    if (!shared) h += '<div class="warn"><i></i><span>Could not reach the server, so this is a single-person copy that is not saved. Check your connection and reload the page.</span></div>';
    if (!canWrite) h += '<div class="warn"><i></i><span>' + (noId ? "Sign in to claude.ai to edit. Until then you can only look." : "You can look but not edit. Ask the owner to share this page with you as a Contributor.") + "</span></div>";
    box.innerHTML = h ? '<div style="display:flex;flex-direction:column;gap:12px">' + h + "</div>" : "";
  }
  function inviteUrl() { return location.href.split("#")[0].split("?")[0] + "#join=" + cur; }
  function renderInv() {
    var box = $("invslot");
    if (!showInvBox) { box.innerHTML = ""; return; }
    var old = box.querySelector("input"); if (old) return;
    box.innerHTML = '<div style="display:flex;flex-direction:column;gap:8px"><div class="invbox"><input id="invbox" type="text" readonly aria-label="Invite link" value="' + esc(inviteUrl()) + '"><button type="button" class="pill out sm" data-a="invcopy" style="border-color:#111">Copy</button></div><p class="meta" style="margin:0 8px">Copy the link from the box.</p></div>';
  }

  function ring(pct, dark) {
    var r = 38, c = 2 * Math.PI * r;
    return '<div class="ring"><svg width="92" height="92" viewBox="0 0 92 92"><circle cx="46" cy="46" r="' + r + '" fill="none" stroke="' + (dark ? "rgba(255,255,255,.2)" : "#ECECE9") + '" stroke-width="8"/><circle cx="46" cy="46" r="' + r + '" fill="none" stroke="' + (dark ? "#fff" : "#0E0E0E") + '" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct / 100)).toFixed(1) + '"/></svg><b>' + pct + "%</b></div>";
  }
  function renderProg(data) {
    var total = flat.length, done = flat.filter(isPacked).length, pct = total ? Math.round(done * 100 / total) : 0;
    var mine = flat.filter(function (it) { return it.st.assignee === me.id; }), left = mine.filter(function (it) { return !isPacked(it); }).length;
    var won = total > 0 && done === total;
    var sub = !mine.length ? "Tap an item’s avatar to claim it." : left ? "You have " + left + (left === 1 ? " item" : " items") + " left" : "Your items are all packed";
    $("prog").innerHTML = won
      ? '<div class="prog done" role="status">' + ring(100, true) + '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start"><span class="t1">Level clear! Everything is packed. Safe travels.</span><span class="t2">' + done + " of " + total + ' packed by the group</span><button type="button" class="pill sm" data-a="copy" style="background:#fff;color:#111;margin-top:4px">Copy list</button></div></div>'
      : '<div class="prog">' + ring(pct, false) + '<div style="flex:1;display:flex;flex-direction:column;gap:4px;align-items:flex-start"><span class="t1">' + done + " of " + total + ' packed by the group</span><span class="t2">' + sub + "</span></div></div>";
  }

  var toolsKey = "";
  function renderTools(data) {
    var box = $("listtools"), total = flat.length;
    if (total <= 30) { box.innerHTML = ""; toolsKey = ""; query = ""; catSel = "all"; return; }
    var key = total + "|" + catSel + "|" + data.map(function (g) { return g.name + g.items.length; }).join(",");
    if (key === toolsKey) return;
    toolsKey = key;
    var chips = '<button type="button" data-a="cat" data-v="all" class="' + (catSel === "all" ? "on" : "") + '">All <span>' + total + "</span></button>";
    data.forEach(function (g) { chips += '<button type="button" data-a="cat" data-v="' + esc(g.name) + '" class="' + (catSel === g.name ? "on" : "") + '">' + esc(g.name) + " <span>" + g.items.length + "</span></button>"; });
    box.innerHTML = '<label class="search">' + ic("search", 18, 1.8, "#8F8F8A") + '<input id="q" type="search" placeholder="Search ' + total + ' items" value="' + esc(query) + '" aria-label="Search items" autocomplete="off"></label><div class="cats">' + chips + "</div>";
  }

  function rowHTML(it, others) {
    var s = stateOf(it), st = it.st, packed = isPacked(it), a = st.assignee;
    var checked = s === "minePacked" || s === "otherPacked";
    var lock = s === "other" || s === "otherPacked" || s === "askMe" || s === "asked" || !canWrite;
    var who = {
      none: "", mine: "You are bringing this", minePacked: "You · packed", other: nmOf(a) + " is bringing this", otherPacked: nmOf(a) + " · packed",
      askMe: (st.from && members[st.from] ? nmOf(st.from) : "A friend") + " asked you to bring this", asked: "Asked " + nmOf(a) + ". Waiting for a reply",
      stale: "The quantity changed since this was ticked. Tick again to confirm."
    }[s];
    var act = s === "askMe" || s === "stale";
    var sub = who || (checked ? "" : it.note);
    var open = expanded === it.id;
    var h = '<div class="item' + (open ? " open" : "") + (s === "askMe" ? " askme" : "") + (checked ? " packed" : "") + '" id="it-' + it.id + '">' +
      '<div class="main"><button type="button" class="cb' + (checked ? " on" : "") + (s === "stale" ? " stale" : "") + (lock && !canWrite ? "" : "") + ((s === "other" || s === "otherPacked" || s === "askMe") ? " lock" : "") + '" data-a="tick" data-id="' + it.id + '" role="checkbox" aria-checked="' + checked + '" aria-label="' + esc(it.name) + '"' + (lock ? " disabled" : "") + ">" + (checked ? "✓" : "") + "</button>" +
      '<div class="nm" data-a="toggle" data-id="' + it.id + '" role="button" tabindex="0" aria-expanded="' + open + '"><span>' + esc(it.name) + "</span>" + (sub ? '<span class="sub' + (act ? " act" : "") + '">' + esc(sub) + "</span>" : "") + "</div>" +
      ((it.qty > 1 || (it.qty && !it.custom)) ? '<span class="qty">×' + it.qty + "</span>" : "");
    var avId = (s === "none") ? null : (a || null);
    h += avId ? '<button type="button" class="oav av" data-a="av" data-id="' + it.id + '" aria-label="' + esc(it.name) + ": " + (avId === me.id ? "you" : esc(nmOf(avId))) + '. Change who brings it" style="background:' + avBg(avId) + ";color:" + (avId === me.id ? "#fff" : "#111") + '">' + esc(initial(avId)) + "</button>"
      : '<button type="button" class="oav av none" data-a="av" data-id="' + it.id + '" aria-label="Claim ' + esc(it.name) + '"' + (canWrite ? "" : " disabled") + ">+</button>";
    h += "</div>";
    if (s === "askMe") h += '<div class="askrow"><button type="button" data-a="yes" data-id="' + it.id + '"' + (canWrite ? "" : " disabled") + '>I\'ll bring it</button><button type="button" class="o" data-a="no" data-id="' + it.id + '"' + (canWrite ? "" : " disabled") + ">Can't</button></div>";
    if (open) {
      var cq = it.qty || 1, d = canWrite ? "" : " disabled";
      h += '<div class="more"><div class="row sb"><span class="qs"><button type="button" data-a="qm" data-id="' + it.id + '" aria-label="Fewer ' + esc(it.name) + '"' + (cq <= 1 || !canWrite ? " disabled" : "") + '>−</button><span>Qty ' + cq + '</span><button type="button" data-a="qp" data-id="' + it.id + '" aria-label="More ' + esc(it.name) + '"' + (cq >= 99 || !canWrite ? " disabled" : "") + '>+</button></span><button type="button" class="txtbtn" data-a="rm" data-id="' + it.id + '"' + d + ' aria-label="Remove ' + esc(it.name) + '">Remove</button></div>' +
        '<span class="meta4">Who brings it</span><div class="pick">';
      var cursel = a || "";
      h += '<button type="button" data-a="pick" data-id="' + it.id + '" data-v=""' + (cursel === "" ? ' class="on"' : "") + d + '><span class="av" style="width:40px;height:40px;background:#fff;color:#6B6B66;box-shadow:inset 0 0 0 1.5px #D6D6D2">+</span>Nobody</button>';
      [me.id].concat(others).forEach(function (id) { h += '<button type="button" data-a="pick" data-id="' + it.id + '" data-v="' + esc(id) + '"' + (cursel === id ? ' class="on"' : "") + d + ">" + av(id) + "<span>" + esc(id === me.id ? "Me" : nmOf(id)) + "</span></button>"; });
      if (a && a !== me.id && others.indexOf(a) === -1) h += '<button type="button" class="on" data-a="pick" data-id="' + it.id + '" data-v="' + esc(a) + '">' + av(a) + "<span>" + esc(nmOf(a)) + "</span></button>";
      h += "</div></div>";
    }
    return h + "</div>";
  }
  function renderList(data) {
    var others = otherIds(), q = query.trim().toLowerCase(), show = flat.length > 30, h = "", shown = 0;
    data = data || build();
    data.forEach(function (g) {
      if (show && catSel !== "all" && g.name !== catSel) return;
      var its = g.items.filter(function (it) { return !(show && q) || it.name.toLowerCase().indexOf(q) >= 0; });
      if (!its.length) return;
      shown += its.length;
      var gd = g.items.filter(isPacked).length;
      h += '<section class="grp"><h3><span>' + esc(g.name) + "</span><small>" + gd + " / " + g.items.length + "</small></h3>" + its.map(function (it) { return rowHTML(it, others); }).join("") + "</section>";
    });
    if (!shown && flat.length) h = '<p class="hint-row">Nothing matches that search.</p>';
    $("list").innerHTML = h;
    $("addform").hidden = false;
  }

  function renderWho() {
    if (tab !== "who") return;
    var buckets = {}, order = [], none = [];
    Object.keys(members).forEach(function (id) { buckets[id] = []; });
    buckets[me.id] = buckets[me.id] || [];
    flat.forEach(function (it) { var a = it.st.assignee; if (!a) { none.push(it); return; } (buckets[a] = buckets[a] || []).push(it); });
    order = Object.keys(buckets).sort(function (x, y) { return x === me.id ? -1 : y === me.id ? 1 : x < y ? -1 : 1; });
    var claimed = flat.length - none.length, total = flat.length, packedAll = flat.filter(isPacked).length;
    if (whoSel !== "all" && order.indexOf(whoSel) < 0) whoSel = "all";
    var row = '<button type="button" data-a="who" data-v="all" class="' + (whoSel === "all" ? "on" : "") + '"><span class="av" style="background:#fff;color:#111">' + total + "</span>Everyone<small>" + packedAll + " packed</small></button>";
    order.forEach(function (id) {
      var l = buckets[id], d = l.filter(isPacked).length;
      row += '<button type="button" data-a="who" data-v="' + esc(id) + '" class="' + (whoSel === id ? "on" : "") + '">' + av(id) + esc(id === me.id ? "You" : nmOf(id)) + "<small>" + (claimed ? d + " / " + l.length : "0") + "</small></button>";
    });
    $("whoRow").innerHTML = row;
    if (!claimed) {
      $("whoCards").innerHTML = '<div style="display:flex;flex-direction:column;gap:8px"><span class="emptyline">Nobody has claimed anything yet.</span><span class="meta" style="padding:0 6px">On the List tab, tap an item’s avatar to claim it or ask a friend.</span>' + ghosts(3) + "</div>";
      return;
    }
    function stTxt(it) { var pk = isPacked(it); return pk ? ["Packed", "#55554F", 400] : it.st.status === "asked" ? ["Waiting for a reply", "#B4532A", 400] : ["Not packed yet", "#6B6B66", 300]; }
    function card(title, list, sub, id, bg) {
      var h = '<section class="pcard" style="background:' + bg + '"><div class="hd">' + (id ? av(id, "", "width:36px;height:36px;font-size:14px") : '<span class="av" style="width:36px;height:36px;font-size:14px;border:1.5px dashed #BDBDB8;background:#fff;color:#6B6B66">?</span>') + "<b>" + esc(title) + '</b><small class="meta4">' + esc(sub) + "</small></div>";
      if (!list.length) h += '<p class="meta" style="padding:0 4px">Nothing yet.</p>';
      list.forEach(function (it) { var s = stTxt(it); h += '<div class="r"><span>' + esc(it.name) + (it.qty ? " ×" + it.qty : "") + '</span><span style="color:' + s[1] + ";font-weight:" + s[2] + '">' + s[0] + "</span></div>"; });
      return h + "</section>";
    }
    var out = "";
    order.forEach(function (id) {
      if (whoSel !== "all" && whoSel !== id) return;
      var l = buckets[id], d = l.filter(isPacked).length, i = avIdx(id);
      out += card(id === me.id ? "You" : nmOf(id), l, d + " of " + l.length + " packed", id, id === me.id ? "#fff" : i < 0 ? "#fff" : TINT[i]);
    });
    if (whoSel === "all") out += card("Nobody yet", none, none.length + " to claim", null, "#fff");
    $("whoCards").innerHTML = out;
  }

  function exportText(data) {
    var lines = [(tripDoc.name || "Trip").toUpperCase(), ""];
    data.forEach(function (grp) {
      lines.push(grp.name.toUpperCase());
      grp.items.forEach(function (it) {
        var a = it.st.assignee;
        lines.push((isPacked(it) ? "[x] " : "[ ] ") + it.name + (it.qty ? " x" + it.qty : "") + (a ? " - " + nmOf(a) + (it.st.status === "asked" ? " (asked)" : "") : ""));
      });
      lines.push("");
    });
    $("export").value = lines.join("\n");
  }

  // ---------- expenses ----------
  function parseAmount(raw) {
    var t = String(raw).replace(/,/g, "").trim();
    if (!/^(\d+(\.\d{1,2})?|\.\d{1,2})$/.test(t)) return null;
    var n = parseFloat(t);
    if (!isFinite(n) || n <= 0 || n > 10000000) return null;
    return Math.round(n * 100) / 100;
  }
  function expList() {
    return Object.keys(expenses).filter(function (k) { var e = expenses[k]; return typeof e.amount === "number" && isFinite(e.amount) && e.amount > 0; })
      .sort(function (a, b) { return (expenses[b].addedAt || 0) - (expenses[a].addedAt || 0); });
  }
  function canEditExp(e) { return canWrite && (e.by === me.id || isOwner()); }
  function payerOpts(current) {
    var ids = Object.keys(members); if (ids.indexOf(me.id) === -1) ids.unshift(me.id);
    if (current && ids.indexOf(current) === -1) ids.push(current);
    ids.sort(function (x, y) { return x === me.id ? -1 : y === me.id ? 1 : x < y ? -1 : 1; });
    return ids.map(function (id) { return '<option value="' + esc(id) + '"' + (id === (current || me.id) ? " selected" : "") + ">" + esc(id === me.id ? "You" : nmOf(id)) + "</option>"; }).join("");
  }
  function renderExpenses() {
    if (tab !== "money") return;
    var ids = expList(), total = 0, paid = {};
    ids.forEach(function (k) { var e = expenses[k]; total += e.amount; paid[e.paidBy] = (paid[e.paidBy] || 0) + e.amount; });
    total = Math.round(total * 100) / 100;
    var people = Object.keys(members); if (people.indexOf(me.id) === -1) people.push(me.id);
    ids.forEach(function (k) { var p = expenses[k].paidBy; if (p && people.indexOf(p) === -1) people.push(p); });
    people.sort(function (x, y) { return x === me.id ? -1 : y === me.id ? 1 : x < y ? -1 : 1; });
    var n = people.length || 1, share = Math.round(total / n * 100) / 100;
    var ph = photoCls(cleanSettings(tripDoc.settings).type);
    $("tiles").innerHTML = '<div class="tile p ' + ph + '"><span>Total spent</span><strong>' + fmt(total) + '</strong></div><div class="tile s"><span>Your share</span><strong>' + fmt(share) + "</strong></div>";
    var ps = $("exppaid"), keep = ps.value;
    ps.innerHTML = payerOpts(keep && people.indexOf(keep) >= 0 ? keep : me.id);
    var dis = !canWrite;
    ["expwhat", "expamt", "exppaid", "expsubmit", "expquick"].forEach(function (i) { $(i).disabled = dis; });
    $("expform").classList.toggle("compact", ids.length > 0 && !expFormOpen);
    var l = "";
    if (!ids.length) l = '<span class="emptyline">No expenses yet.</span>' + ghosts(2);
    ids.forEach(function (k) {
      var e = expenses[k], payer = e.paidBy === me.id ? "You" : nmOf(e.paidBy);
      if (editingExp === k && draft) {
        l += '<div class="editcard"><div class="fld"><label class="lbl" for="ew-' + k + '">What was it for?</label><input class="in" id="ew-' + k + '" type="text" maxlength="60" value="' + esc(draft.what) + '" style="background:#fff;box-shadow:inset 0 0 0 1.5px #111" data-a="dw"></div>' +
          '<div style="display:flex;gap:8px"><div class="fld" style="flex:0 0 120px"><label class="lbl" for="ea-' + k + '">Amount</label><input class="in' + (draft.err ? " err" : "") + '" id="ea-' + k + '" type="text" inputmode="decimal" value="' + esc(draft.amount) + '" data-a="da"></div>' +
          '<div class="fld" style="flex:1"><label class="lbl" for="ep-' + k + '">Paid by</label><select class="in" id="ep-' + k + '" data-a="dp">' + payerOpts(draft.paidBy) + "</select></div></div>" +
          (draft.err ? '<p class="errtxt" role="alert">' + esc(draft.err) + "</p>" : "") +
          '<div style="display:flex;gap:8px"><button type="button" class="btn" style="flex:1;height:48px" data-a="esave" data-id="' + k + '" id="esave-' + k + '">Save</button><button type="button" class="btn out" style="flex:1;height:48px" data-a="ecancel" id="ecancel-' + k + '">Cancel</button></div></div>';
      } else {
        var dim = editingExp ? ' style="opacity:.5"' : "";
        l += '<div class="led"' + dim + ">" + av(e.paidBy) + '<div class="w">' + esc(String(e.what || "Expense").slice(0, 60)) + "<small>Paid by " + esc(payer) + '</small></div><span class="amt">' + fmt(e.amount) + "</span>" +
          (canEditExp(e) && !editingExp ? '<div class="acts"><button type="button" data-a="eedit" data-id="' + k + '" id="eedit-' + k + '" aria-label="Edit ' + esc(e.what || "expense") + '">Edit</button><button type="button" class="d' + (armedDel === k ? " arm" : "") + '" data-a="edel" data-id="' + k + '" id="edel-' + k + '" aria-label="Delete ' + esc(e.what || "expense") + '">' + (armedDel === k ? "Tap again" : "Delete") + "</button></div>" : "") + "</div>";
      }
    });
    $("expList").innerHTML = l;
    var sh = '<h4>Paid and share</h4>';
    people.forEach(function (id) { sh += '<div class="r">' + av(id) + "<span>" + esc(id === me.id ? "You" : nmOf(id)) + '</span><span class="meta">Paid ' + fmt(paid[id] || 0) + ". Share " + fmt(share) + "</span></div>"; });
    sh += '<p class="meta4" style="margin:6px 0 0">Share is the total split equally between ' + n + (n === 1 ? " person" : " people") + ". This page does not work out who owes whom.</p>";
    $("expPeople").innerHTML = sh;
  }
  var expFormOpen = false;
  function setExpErr(msg) { var e = $("experr"); e.textContent = msg || ""; e.hidden = !msg; $("expamt").classList.toggle("err", !!msg); if (msg) announce(msg); }

  // ---------- plan (itinerary) ----------
  var PCATS = [["act", "Activities", "act"], ["see", "Places to visit", "pin"], ["must", "Must-do", "must"], ["eat", "Places to eat", "eat"]];
  var PSHORT = { act: "Activities", see: "Places", must: "Must-do", eat: "Food" };
  var PEXAMPLES = [
    { cat: "must", time: "09:00", title: "Book scooter rental", place: "Panjim", note: "Bring licence and ID" },
    { cat: "see", time: "11:30", title: "Chapora Fort", place: "Chapora, Goa", note: "" },
    { cat: "eat", time: "14:00", title: "Lunch at Fisherman's Wharf", place: "Candolim", note: "" }
  ];
  var planScroll = false, planDenied = false;
  function pcatOf(id) { for (var i = 0; i < PCATS.length; i++) if (PCATS[i][0] === id) return { id: PCATS[i][0], name: PCATS[i][1], icon: PCATS[i][2] }; return { id: "act", name: PCATS[0][1], icon: PCATS[0][2] }; }
  function extractUrl(raw) { var m = /https?:\/\/[^\s<>"']+/i.exec(String(raw || "")); return m ? m[0] : ""; }
  function validMapUrl(u) {
    try {
      u = String(u || ""); if (u.length > 300) return false;
      var x = new URL(u); if (x.protocol !== "https:") return false;
      var h = x.hostname.toLowerCase(), p = x.pathname;
      if (h === "maps.app.goo.gl" || h === "maps.google.com") return true;
      if (h === "goo.gl") return /^\/maps/.test(p);
      return /^(www\.)?google\.(com|co\.[a-z]{2}|[a-z]{2,3})$/.test(h) && /^\/maps/.test(p);
    } catch (e) { return false; }
  }
  function mapsHref(s) { if (s.map) return s.map; if (s.place) return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s.place); return ""; }
  function fmtTime(t) { var h = +t.slice(0, 2), ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return h + ":" + t.slice(3) + " " + ap; }
  function stopList() {
    return Object.keys(plan).filter(function (k) { return k !== "_days" && plan[k] && typeof plan[k].title === "string" && plan[k].title.trim(); }).map(function (k) {
      var s = plan[k], day = Math.floor(+s.day); if (!isFinite(day) || day < 0) day = 0; if (day > 61) day = 61;
      return { id: k, title: String(s.title).slice(0, 80), cat: pcatOf(s.cat).id, day: day, time: /^\d\d:\d\d$/.test(s.time || "") ? s.time : "", place: String(s.place || "").slice(0, 80),
        note: String(s.note || "").slice(0, 200), map: validMapUrl(s.map) ? s.map : "", done: s.done === true, by: s.by, addedAt: +s.addedAt || 0 };
    });
  }
  // One day per night plus one, any day a stop sits on, and any days a friend added with "+ Day".
  function dayCount() {
    var n = cleanSettings(tripDoc && tripDoc.settings).nights + 1, m = plan._days ? Math.floor(+plan._days.count) || 0 : 0;
    stopList().forEach(function (s) { if (s.day > n) n = s.day; });
    return Math.min(61, Math.max(n, m));
  }
  function stopHTML(s, ghost) {
    var c = pcatOf(s.cat), link = ghost ? "" : mapsHref(s);
    var sub = (s.time ? fmtTime(s.time) : "") + (s.time && s.place ? " · " : "") + (s.place || "");
    var main = '<span class="stitle">' + esc(s.title) + "</span>" + (sub ? '<span class="stime">' + esc(sub) + "</span>" : "") + (s.note ? '<span class="meta snote">' + esc(s.note) + "</span>" : "");
    var tick = c.id !== "must" ? "" : ghost ? '<span class="ptick"></span>'
      : '<button type="button" class="ptick' + (s.done ? " on" : "") + '" data-a="ptick" data-id="' + s.id + '" aria-pressed="' + (s.done ? "true" : "false") + '" aria-label="' + (s.done ? "Mark as not done" : "Mark as done") + '"' + (canWrite ? "" : " disabled") + ">" + ic("tick", 18, 2.4) + "</button>";
    return '<div class="stop' + (s.done ? " done" : "") + '"' + (ghost ? "" : ' id="st-' + s.id + '"') + '><div class="top"><span class="sico c-' + c.id + '">' + ic(c.icon, 18, 1.7) + "</span>" +
      (ghost ? '<div class="sbody">' + main + "</div>" : '<button type="button" class="sbody" data-a="pedit" data-id="' + s.id + '" aria-label="Edit ' + esc(s.title) + '">' + main + "</button>") + tick + "</div>" +
      (ghost ? "" : '<div class="bot">' + (link ? '<a class="maplink" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + ic("pin", 14, 1.8) + "Open in Maps</a>" : "") + '<span style="flex:1"></span>' + av(s.by) + '<span class="meta">' + esc(s.by === me.id ? "You" : nmOf(s.by)) + "</span></div>") + "</div>";
  }
  function renderPlan() {
    if (tab !== "plan") return;
    var n = dayCount(); if (planDay > n) planDay = n; if (planDay < 0) planDay = 1;
    var all = stopList(), cnt = {};
    all.forEach(function (s) { cnt[s.day] = (cnt[s.day] || 0) + 1; });
    var chip = function (d, label) { return '<button type="button" role="tab" data-a="pday" data-v="' + d + '" class="' + (planDay === d ? "on" : "") + '" aria-selected="' + (planDay === d ? "true" : "false") + '">' + label + (cnt[d] ? " <span>" + cnt[d] + "</span>" : "") + "</button>"; };
    var days = chip(0, "Ideas");
    for (var d = 1; d <= n; d++) days += chip(d, "Day " + d);
    if (canWrite && n < 61) days += '<button type="button" class="addday" data-a="padday">+ Day</button>';
    $("planDays").innerHTML = days;
    var fc = "";
    if (all.length) {
      fc = '<button type="button" data-a="pcat" data-v="all" class="' + (planCat === "all" ? "on" : "") + '">All</button>';
      PCATS.forEach(function (c) { fc += '<button type="button" data-a="pcat" data-v="' + c[0] + '" class="' + (planCat === c[0] ? "on" : "") + '">' + PSHORT[c[0]] + "</button>"; });
    } else planCat = "all";
    $("planCats").innerHTML = fc;
    var rows = all.filter(function (s) { return s.day === planDay && (planCat === "all" || s.cat === planCat); })
      .sort(function (a, b) { return (a.time === b.time ? a.addedAt - b.addedAt : a.time < b.time ? -1 : 1); });
    var h = "";
    if (!planLoaded) h = "";
    else if (planDenied) h = '<div class="warn"><i></i><span>The plan is not switched on for this app yet. The app owner needs to publish the updated Firebase rules once, then reload this page.</span></div>';
    else if (!all.length && exPlan) {
      h = '<div class="exwrap" data-a="plex" role="button" tabindex="0" aria-label="Example stops. Tap to add your first stop."><span class="exlabel">Example. Tap to add your first stop.</span>' + PEXAMPLES.map(function (e) { return stopHTML(e, true); }).join("") + "</div>";
    } else if (!rows.length) {
      h = '<span class="emptyline">' + (planCat !== "all" ? "Nothing of this type " + (planDay ? "on Day " + planDay : "in Ideas") + " yet." : planDay === 0 ? "No ideas yet. Drop places you would like to visit here, then move them to a day." : "Nothing planned for Day " + planDay + " yet.") + "</span>";
    } else h = rows.map(function (s) { return stopHTML(s, false); }).join("");
    if (canWrite && planLoaded && !planDenied) h += '<button type="button" class="btn out" data-a="padd" id="padd">+ Add a stop</button>';
    $("planList").innerHTML = h;
    if (planScroll) { planScroll = false; var on = $("planDays").querySelector(".on"); if (on) $("planDays").scrollLeft = Math.max(0, on.offsetLeft - 40); }
  }
  function renderPlanSheet(force) {
    var box = $("ovPlan");
    if (!planSheet || !tripDoc) { box.innerHTML = ""; return; }
    if (box.querySelector("#ptitle") && !force) return;
    var v = planSheet.v, n = dayCount(), editing = !!planSheet.id;
    var dopts = '<option value="0"' + (v.day === 0 ? " selected" : "") + ">Ideas</option>";
    for (var d = 1; d <= n; d++) dopts += '<option value="' + d + '"' + (v.day === d ? " selected" : "") + ">Day " + d + "</option>";
    var cg = PCATS.map(function (c) { return '<button type="button" data-a="pc" data-v="' + c[0] + '" class="' + (v.cat === c[0] ? "on" : "") + '" aria-pressed="' + (v.cat === c[0] ? "true" : "false") + '">' + ic(c[2], 16, 1.8) + c[1] + "</button>"; }).join("");
    box.innerHTML = '<div class="scrim" data-a="pclose"></div><div class="sheet tall" role="dialog" aria-modal="true" aria-labelledby="ph"><h3 id="ph" style="font-size:22px;padding:0 6px;font-weight:400">' + (editing ? "Edit stop" : "Add a stop") + "</h3>" +
      '<div class="cgrid" role="group" aria-label="Type">' + cg + "</div>" +
      '<label class="lbl" for="ptitle" style="margin-top:4px">What</label><input id="ptitle" class="in" maxlength="80" autocomplete="off" placeholder="e.g. Sunset at Chapora Fort" value="' + esc(v.title) + '">' +
      '<div class="twocol"><div><label class="lbl" for="pday">Day</label><select id="pday" class="in">' + dopts + '</select></div><div><label class="lbl" for="ptime">Time (optional)</label><input id="ptime" type="time" class="in" value="' + esc(v.time) + '"></div></div>' +
      '<label class="lbl" for="pplace">Place (optional)</label><input id="pplace" class="in" maxlength="80" autocomplete="off" placeholder="e.g. Chapora Fort, Goa" value="' + esc(v.place) + '">' +
      '<label class="lbl" for="pmap">Google Maps link (optional)</label><input id="pmap" class="in" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="400" placeholder="Paste a link from Google Maps" value="' + esc(v.map) + '">' +
      '<span class="meta" style="padding:0 6px">In Google Maps, open the place, tap Share, then Copy link. Leave this empty and the Open in Maps button searches for the place name.</span>' +
      '<label class="lbl" for="pnote">Note (optional)</label><input id="pnote" class="in" maxlength="200" autocomplete="off" placeholder="e.g. Closes at 6, bring ID" value="' + esc(v.note) + '">' +
      '<p class="aerr" id="perr" role="alert" hidden></p><button type="button" class="btn lg" data-a="psave" id="psave" style="margin-top:6px">' + (editing ? "Save changes" : "Add stop") + "</button>" +
      (editing ? '<button type="button" class="btn out' + (planSheet.armed ? " armed" : "") + '" data-a="pdel" id="pdel" style="height:52px">' + (planSheet.armed ? "Tap again to delete" : "Delete stop") + "</button>" : "") +
      '<button type="button" class="txtbtn c" data-a="pclose" id="pcancel">Cancel</button></div>';
  }

  // ---------- notes ----------
  function renderNotes() {
    if (tab !== "notes") return;
    var ids = Object.keys(notes).filter(function (k) { return typeof notes[k].text === "string" && notes[k].text.trim(); })
      .sort(function (a, b) { return (notes[b].addedAt || 0) - (notes[a].addedAt || 0); });
    $("notetext").disabled = !canWrite; $("notepost").disabled = !canWrite;
    var meta = function (n) { return esc(nmOf(n.by) === "You" ? "You" : nmOf(n.by)) + (n.addedAt ? " · " + fmtShort(n.addedAt) : ""); };
    if (!ids.length) {
      $("noteLatest").innerHTML = "";
      $("noteList").innerHTML = exNote
        ? '<div class="exwrap" data-a="nex" role="button" tabindex="0" aria-label="Example note. Tap to write your own."><span class="exlabel">Example. Tap to write your own.</span><div class="ncard"><div class="q">Hotel wifi password: ocean2026. Check-in is after 2 pm.</div><div class="by"><span class="av" style="background:#E4E4E0;color:#111">A</span><span class="meta" style="flex:1">Example</span></div></div></div>'
        : '<div style="display:flex;flex-direction:column;gap:8px"><span class="emptyline">No notes yet.</span><span class="meta" style="padding:0 6px">Notes show up here for everyone in the trip, newest first.</span>' + ghosts(2) + "</div>";
      return;
    }
    var L = notes[ids[0]];
    $("noteLatest").innerHTML = '<div class="latest"><span class="meta4" style="color:#55554F">Latest</span><div class="q">' + esc(String(L.text).slice(0, 500)) + '</div><div class="row" style="gap:8px">' + av(L.by) + '<span class="meta4" style="color:#55554F;flex:1">' + meta(L) + "</span>" + delBtn(ids[0], L, "n") + "</div></div>";
    $("noteList").innerHTML = ids.slice(1).map(function (k) {
      var n = notes[k];
      return '<div class="ncard"><div class="q">' + esc(String(n.text).slice(0, 500)) + '</div><div class="by">' + av(n.by) + '<span class="meta" style="flex:1">' + meta(n) + "</span>" + delBtn(k, n, "n") + "</div></div>";
    }).join("");
  }
  function delBtn(k, n, kind) {
    if (!(canWrite && (n.by === me.id || isOwner()))) return "";
    var armed = kind === "n" ? noteArmed === k : remArmed === k;
    return '<button type="button" class="txtbtn" data-a="' + (kind === "n" ? "ndel" : "rdel") + '" data-id="' + k + '" id="' + (kind === "n" ? "ndel-" : "rdel-") + k + '" aria-label="Delete ' + (kind === "n" ? "note" : "reminder") + '"' + (armed ? ' style="font-weight:500"' : "") + ">" + (armed ? "Tap again" : "Delete") + "</button>";
  }

  // ---------- reminders ----------
  function dismissKey() { return "packlobby_dismissed_" + (cur || "") + "_" + me.id; }
  function getDismissed() {
    var o = Object.assign({}, dismissedMem);
    try { var raw = localStorage.getItem(dismissKey()); if (raw) { var a = JSON.parse(raw); if (Array.isArray(a)) a.forEach(function (k) { o[k] = 1; }); } } catch (e) {}
    return o;
  }
  function dismiss(k) { dismissedMem[k] = 1; try { localStorage.setItem(dismissKey(), JSON.stringify(Object.keys(getDismissed()).slice(-200))); } catch (e) {} }
  function checkDue(nm) {
    if (nm) lastNm = nm;
    var pop = $("ovPop");
    if (view !== "trip" || !tripDoc) { pop.innerHTML = ""; shownRem = null; return; }
    var now = Date.now(), dis = getDismissed();
    var due = Object.keys(reminders).filter(function (k) {
      var r = reminders[k]; return typeof r.at === "number" && r.at <= now && now - r.at < 86400000 && !dis[k] && String(r.text || "").trim();
    }).sort(function (a, b) { return reminders[a].at - reminders[b].at; });
    if (!due.length) { pop.innerHTML = ""; shownRem = null; return; }
    var k = due[0], r = reminders[k];
    var by = r.by === me.id ? "You" : (lastNm[r.by] ? lastNm[r.by].name : "a friend");
    var html = '<div class="scrim"></div><div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="popText"><div class="row" style="gap:10px"><span class="circ" style="background:#0E0E0E;color:#fff">' + ic("bell", 20, 1.7) + '</span><span class="meta" style="font-size:14px">Reminder</span></div><span id="popText" style="font-size:26px;line-height:1.15;margin-top:6px;overflow-wrap:anywhere">' + esc(String(r.text).slice(0, 100)) + '</span><span style="font-size:14px;font-weight:300;color:#55554F">Set by ' + esc(by) + " for " + esc(fmtWhen(r.at)) + (due.length > 1 ? " · " + (due.length - 1) + " more waiting" : "") + '</span><button type="button" class="btn lg" id="popOk" data-a="gotit" data-id="' + k + '" style="margin-top:10px">Got it</button></div>';
    if (shownRem !== k || !pop.firstChild) { pop.innerHTML = html; shownRem = k; var b = $("popOk"); if (b) try { b.focus(); } catch (e) {} }
    else if (pop.firstChild && pop.querySelector(".sheet span:nth-of-type(3)")) { pop.innerHTML = html; try { $("popOk").focus(); } catch (e) {} }
  }
  function renderReminders() {
    if (tab !== "alerts") return;
    var now = Date.now();
    var ids = Object.keys(reminders).filter(function (k) { return typeof reminders[k].at === "number" && String(reminders[k].text || "").trim(); });
    var up = ids.filter(function (k) { return reminders[k].at > now; }).sort(function (a, b) { return reminders[a].at - reminders[b].at; });
    var past = ids.filter(function (k) { return reminders[k].at <= now; }).sort(function (a, b) { return reminders[b].at - reminders[a].at; });
    $("remtext").disabled = !canWrite; $("remat").disabled = !canWrite; $("rempost").disabled = !canWrite;
    var ph = photoCls(cleanSettings(tripDoc.settings).type), nextK = up[0];
    if (nextK) {
      var r = reminders[nextK];
      $("remNext").innerHTML = '<div class="next ' + ph + '"><span class="glass">Next up · ' + esc(rel(r.at)) + '</span><div><b>' + esc(String(r.text).slice(0, 100)) + "</b><small>" + esc(fmtWhen(r.at)) + " · set by " + esc(nmOf(r.by)) + "</small></div></div>";
    } else $("remNext").innerHTML = "";
    var rest = up.slice(1).concat(past);
    var h = "";
    if (!ids.length) h = '<span class="emptyline">No reminders yet.</span>' + ghosts(2);
    rest.forEach(function (k) {
      var r = reminders[k], isPast = r.at <= now;
      h += '<div class="remrow' + (isPast ? " past" : "") + '"><span class="ic">' + ic("bell", 18, 1.6) + '</span><div class="w">' + esc(String(r.text).slice(0, 100)) + "<small>" + esc(fmtWhen(r.at)) + (isPast ? " · done" : "") + " · set by " + esc(r.by === me.id ? "You" : nmOf(r.by)) + "</small></div>" + delBtn(k, r, "r") + "</div>";
    });
    $("remList").innerHTML = h;
  }

  // ---------- trip details ----------
  function renderDetails() {
    if (tab !== "details") return;
    var locked = !isOwner() || !canWrite;
    $("detTag").innerHTML = locked ? '<span class="pill sm out" style="height:32px;padding:0 12px;font-size:12px;color:#55554F;pointer-events:none">' + ic("lock", 14, 1.8) + "Locked</span>" : '<span class="meta4">Saves automatically</span>';
    renderCtl($("tripCtl"), detC, locked);
  }
  function syncDet() {
    if (!tripDoc) return;
    var s = cleanSettings(tripDoc.settings);
    if (saveTimer) return;
    detC = { name: tripDoc.name || "", type: s.type, nights: s.nights, climate: s.climate, intl: s.intl, laundry: s.laundry, camera: s.camera };
  }

  // ---------- menu sheet ----------
  function renderMenu() {
    var box = $("ovMenu");
    if (!menuOpen || !tripDoc) { box.innerHTML = ""; return; }
    var removed = Object.keys(items).filter(function (k) { return items[k].removed; }).length;
    var item = function (a, icon, label, cls) { return '<button type="button" class="mi ' + (cls || "") + '" data-a="' + a + '"><span class="ic">' + ic(icon, 18, 1.7) + "</span>" + label + "</button>"; };
    var h = '<div class="scrim" data-a="menuClose"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Trip actions"><span class="meta" style="padding:0 6px 4px">' + esc(tripDoc.name || "Trip") + "</span>" +
      item("mDetails", "sliders", "Trip details") + item("mCopy", "copy", "Copy list") + item("mClear", "undo", "Unpack my items");
    if (removed) h += item("mRestore", "undo", "Restore removed (" + removed + ")");
    if (isOwner()) {
      h += delArmed ? '<button type="button" class="mi arm" data-a="mDelete" id="deltrip">' + ic("trash", 18, 1.8) + 'Tap again to delete for everyone</button><span class="meta4" style="text-align:center">Resets in 4 seconds</span>'
        : item("mDelete", "trash", "Delete trip", "d");
    }
    if (!delArmed) h += '<button type="button" class="btn out" data-a="menuClose" style="height:52px;margin-top:10px" id="menuClose">Close</button>';
    else h += '<button type="button" class="btn out" data-a="menuClose" style="height:52px;margin-top:10px">Close</button>';
    box.innerHTML = h + legalLinks() + "</div>";
  }
