/* BookVizion TV shell. No-ops unless the head script set html.bv-tv. */
(function () {
  if (!document.documentElement.classList.contains("bv-tv")) return;

  var GOLD_VER = "1.0";
  var root = document.documentElement;
  var mode = "shelf";
  var shelfCol = 0;
  var onSettings = false;
  var panelIndex = 0;
  var panelView = "list";
  var pickIndex = 0;
  var exitIndex = 1;
  var railIndex = 0;
  var holdTimer = null;
  var holdFired = false;
  var hintTimer = null;
  var showcaseTimer = null;
  var booted = false;

  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function eng() { return window.__bvEngine || null; }

  var pref = {
    backdrop: lsGet("bv-tv-backdrop", "cozy"),
    dim: isNaN(parseInt(lsGet("bv-tv-dim", "38"), 10)) ? 38 : parseInt(lsGet("bv-tv-dim", "38"), 10),
    logo: lsGet("bv-tv-logo", "1") !== "0",
    tsize: lsGet("bv-tv-tsize", "medium"),
    showcase: lsGet("bv-tv-showcase", "0"),
    guides: lsGet("bv-tv-guides", "0") === "1"
  };
  /* A stored backdrop that no longer exists (Wooden / Storybook Shelves were duplicates and are gone) falls back to Cozy Library. The stored key is only rewritten in that case. */
  if (!(pref.backdrop === "cozy" || pref.backdrop === "empty" || pref.backdrop === "filled")) { pref.backdrop = "cozy"; lsSet("bv-tv-backdrop", "cozy"); }
  if (pref.dim < 0) pref.dim = 0;
  if (pref.dim > 100) pref.dim = 100;

  var PLATE_KEYS = ["cozy", "empty", "filled"];
  var PLATES = {
    cozy: { label: "Cozy Library", url: "assets/backdrops/bookvizion-wallpaper-cozy-library.jpg" },
    empty: { label: "Empty alcove", url: "assets/backdrops/bookvizion-backdrop-empty-alcove.webp" },
    filled: { label: "Filled library", url: "assets/backdrops/bookvizion-backdrop-filled-library.webp" }
  };

  /* Backdrop picker: fetch and decode the three plates once the shelf is up, so the picker opens with its pictures already there instead of empty frames that fill in one by one. References are kept so the decoded bitmaps stay warm. */
  var plateKeep = [];
  window.__bvPreloadPlates = preloadPlates;
  function preloadPlates() {
    PLATE_KEYS.forEach(function (k) {
      var im = new Image();
      im.decoding = "async";
      im.src = PLATES[k].url;
      if (im.decode) im.decode().catch(function () {});
      plateKeep.push(im);
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var APP_ICON = "assets/bookvizion-icon-v2-charcoal-128.png";   // 128 px copy: the 48 px lockup icon used to pull the 1.1 MB original
  var settingsBtn = el("button", "");
  settingsBtn.id = "tvSettingsBtn";
  settingsBtn.type = "button";
  settingsBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.4 13.5a7.7 7.7 0 0 0 .1-1.5 7.7 7.7 0 0 0-.1-1.5l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2h-4l-.4 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.4-1-2 3.4 2 1.6a7.7 7.7 0 0 0-.1 1.5 7.7 7.7 0 0 0 .1 1.5l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2.6 1.5L10 22h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6zM12 15.2A3.2 3.2 0 1 1 15.2 12 3.2 3.2 0 0 1 12 15.2z"/></svg><span>SETTINGS</span>';
  var lockup = el("div", "tv-lockup");
  lockup.innerHTML = '<span class="tv-icon"><img src="' + APP_ICON + '" alt=""></span><span class="tv-name"><span class="tv-word">BookVizion</span></span>';
  lockup.querySelector(".tv-name").appendChild(settingsBtn);
  var caption = el("p", "");
  caption.id = "tvCaption";
  var hintShelf = el("p", "tv-hint");
  hintShelf.id = "tvHintShelf";
  hintShelf.textContent = "Arrows choose  \u00b7  Select open  \u00b7  Menu settings";
  var hintPanel = el("p", "tv-hint");
  hintPanel.id = "tvHintPanel";
  hintPanel.textContent = "Up/Down choose  \u00b7  Left/Right change  \u00b7  Back close";

  var hintRail = el("p", "tv-hint");
  hintRail.id = "tvHintRail";
  hintRail.textContent = "Left/Right choose  \u00b7  Select jump  \u00b7  Down view all spreads  \u00b7  Back return";
  var hintOv = el("p", "tv-hint");
  hintOv.id = "tvHintOv";
  hintOv.textContent = "Arrows choose  \u00b7  Select jump to that spread  \u00b7  Back return to your page";
  var hintRead = el("p", "tv-hint");
  hintRead.id = "tvHintRead";
  hintRead.textContent = "Arrows turn  \u00b7  Select text  \u00b7  Up controls  \u00b7  Down pages  \u00b7  Back shelf";
  var readBar = el("div", "");
  readBar.id = "tvReadBar";
  readBar.setAttribute("role", "toolbar");
  readBar.setAttribute("aria-label", "Reader controls");
  var barText = el("button", "tv-bar-btn", "Text");
  barText.type = "button";
  barText.id = "tvBarText";
  var barPause = el("button", "tv-bar-btn", "Pause");
  barPause.type = "button";
  barPause.id = "tvBarPause";
  readBar.appendChild(barText);
  readBar.appendChild(barPause);

  var panel = el("aside", "");
  panel.id = "tvPanel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Settings");
  var info = el("div", "");
  info.id = "tvInfo";
  var exitBox = el("div", "");
  exitBox.id = "tvExit";

  document.body.appendChild(lockup);
  document.body.appendChild(caption);
  document.body.appendChild(hintShelf);
  document.body.appendChild(hintPanel);
  document.body.appendChild(hintRail);
  document.body.appendChild(hintOv);
  document.body.appendChild(hintRead);
  document.body.appendChild(readBar);
  document.body.appendChild(panel);
  document.body.appendChild(info);
  document.body.appendChild(exitBox);

  settingsBtn.addEventListener("click", function () { openPanel(); });

  function applyChrome() {
    root.style.setProperty("--tv-dim", String(pref.dim / 100));
    var plate = PLATES[pref.backdrop] || PLATES.cozy;
    root.style.setProperty("--tv-plate", 'url("' + plate.url + '")');
    root.classList.toggle("tv-logo-off", !pref.logo);
    root.setAttribute("data-tv-tsize", pref.tsize);
    var e = eng();
    var simple = e && e.readingMode && e.readingMode() === "simple";
    root.classList.toggle("tv-simple", !!simple);
    root.classList.toggle("tv-reading", document.body && !document.body.classList.contains("shelf-open"));
    syncGear();
    snapTextFold();
  }

  function bumpHint() {
    hintShelf.classList.remove("tv-hint-dim");
    hintPanel.classList.remove("tv-hint-dim");
    if (hintTimer) clearTimeout(hintTimer);
    hintTimer = setTimeout(function () {
      hintShelf.classList.add("tv-hint-dim");
      hintPanel.classList.add("tv-hint-dim");
    }, 5000);
  }

  function is3d() { var e = eng(); return !!(e && e.shelfView && e.shelfView() === "3d"); }
  function books() { return Array.prototype.slice.call(document.querySelectorAll("#shelf .sbook")); }

  function paintShelfFocus() {
    var nodes = books();
    if (!nodes.length) return;
    var remembered = window.__bvTvFocusId;
    if (remembered) {
      for (var i = 0; i < nodes.length; i++) if (nodes[i].getAttribute("data-book") === remembered) shelfCol = i;
    }
    if (shelfCol < 0) shelfCol = 0;
    if (shelfCol > nodes.length - 1) shelfCol = nodes.length - 1;
    nodes.forEach(function (n, i) { n.classList.toggle("tv-focus", !onSettings && i === shelfCol); });
    settingsBtn.classList.toggle("tv-focus", onSettings);
    var cur = nodes[shelfCol];
    if (!cur) { caption.textContent = ""; return; }
    var box = cur.getBoundingClientRect();
    if (box.width) {
      caption.style.left = (box.left + box.width / 2) + "px";
      caption.style.top = (box.bottom + 28) + "px";
    }
    var title = "";
    var open = cur.querySelector(".sbookOpen");
    if (open) title = (open.getAttribute("aria-label") || "").replace(/^Open\s+/, "");
    var status = (cur.getAttribute("data-status") || "").replace(/-/g, " ").toUpperCase();
    caption.textContent = "";
    caption.appendChild(document.createTextNode(title));
    if (status) {
      var s = document.createElement("span");
      s.textContent = status;
      caption.appendChild(s);
    }
  }

  window.__bvTvAfterShelf = function () {
    onSettings = false;
    paintShelfFocus();
    applyChrome();
    armShowcase();
  };

  function rowDefs() {
    var e = eng();
    function opt(list, id) {
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].label;
      return list[0].label;
    }
    var modes = [
      { id: "hardcover", label: "Hardcover" },
      { id: "magazine", label: "Magazine" },
      { id: "swipe", label: "Swipe" },
      { id: "scroll", label: "Scroll" },
      { id: "simple", label: "Simple" }
    ];
    var layouts = [{ id: "auto", label: "Auto" }, { id: "single", label: "Single" }, { id: "double", label: "Double" }];
    var sizes = [{ id: "small", label: "Small" }, { id: "medium", label: "Medium" }, { id: "large", label: "Large" }];
    var tsizes = [{ id: "medium", label: "Medium" }, { id: "large", label: "Large" }, { id: "xl", label: "Extra large" }];
    var slides = [{ id: "0", label: "Off" }, { id: "3", label: "3s" }, { id: "5", label: "5s" }, { id: "8", label: "8s" }, { id: "12", label: "12s" }];
    var shows = [{ id: "0", label: "Off" }, { id: "2", label: "2 min" }, { id: "5", label: "5 min" }, { id: "10", label: "10 min" }];
    var views = [{ id: "classic", label: "Classic" }, { id: "3d", label: "3D" }];
    return [
      { group: "DISPLAY", id: "shelfView", label: "Shelf view", kind: "cycle", options: views, get: function () { return e && e.shelfView ? e.shelfView() : "classic"; } },
      { group: "DISPLAY", id: "backdrop", label: "Backdrop", kind: "open", get: function () { return (PLATES[pref.backdrop] || PLATES.cozy).label; } },
      { group: "DISPLAY", id: "dim", label: "Backdrop dim", kind: "slider" },
      { group: "DISPLAY", id: "cover", label: "Cover size", kind: "cycle", options: sizes, get: function () { return e && e.coverSize ? e.coverSize() : "medium"; } },
      { group: "DISPLAY", id: "logo", label: "Show logo", kind: "toggle", get: function () { return pref.logo; } },
      { group: "READING", id: "mode", label: "Reading mode", kind: "cycle", options: modes, get: function () { return e && e.readingMode ? e.readingMode() : "hardcover"; } },
      { group: "READING", id: "layout", label: "Page layout", kind: "cycle", options: layouts, get: function () { return e && e.layoutMode ? e.layoutMode() : "auto"; } },
      { group: "READING", id: "tsize", label: "Text size", kind: "cycle", options: tsizes, get: function () { return pref.tsize; } },
      { group: "READING", id: "slides", label: "Slideshow", kind: "cycle", options: slides, get: function () { return String(e && e.slideSec ? e.slideSec() : 0); } },
      { group: "SOUND & SAFETY", id: "guides", label: "Safety guides", kind: "toggle", get: function () { return pref.guides; } },
      { group: "SOUND & SAFETY", id: "sound", label: "Sound", kind: "toggle", get: function () { return e && e.soundOn ? e.soundOn() : false; } },
      { group: "APP", id: "simple", label: "Simple shelf", kind: "toggle", get: function () { return e && e.readingMode && e.readingMode() === "simple"; } },
      { group: "APP", id: "showcase", label: "Showcase when idle", kind: "cycle", options: shows, get: function () { return pref.showcase; } },
      { group: "APP", id: "remember", label: "Remember my place", kind: "toggle", get: function () { return e && e.rememberOn ? e.rememberOn() : true; } }
    ];
  }

  function cycle(list, id, dir) {
    var i = 0;
    for (var n = 0; n < list.length; n++) if (list[n].id === id) i = n;
    i = (i + dir + list.length) % list.length;
    return list[i].id;
  }

  /* Reading is art first. The sheet is the only text surface, and it stays closed until Select opens it. */
  function artFirst() {
    var e = eng();
    if (!e) return;
    try { e.setTextMode("sheet"); } catch (e1) {}
    try { e.closeText(); } catch (e2) {}
  }

  /* Backdrop dim runs 0..100%. Stops sit every 5 points on the 3 + 5k lattice (the shipped default 38 and Jon's 58 are on it), with 0 and 100 as the two ends, so a value is always reachable and Left/Right returns to exactly where it started. */
  function nextDim(cur, dir) {
    var stops = [0];
    for (var v = 3; v <= 98; v += 5) stops.push(v);
    stops.push(100);
    var i;
    if (dir > 0) { for (i = 0; i < stops.length; i++) if (stops[i] > cur) return stops[i]; return 100; }
    if (dir < 0) { for (i = stops.length - 1; i >= 0; i--) if (stops[i] < cur) return stops[i]; return 0; }
    return cur;
  }

  function changeRow(row, dir) {
    var e = eng();
    if (!e || !row) return;
    if (row.kind === "open") { if (dir) openPicker(); return; }
    if (row.kind === "slider") {
      pref.dim = nextDim(pref.dim, dir);
      lsSet("bv-tv-dim", String(pref.dim));
      applyChrome();
      return;
    }
    if (row.kind === "toggle") {
      var next = !row.get();
      if (row.id === "logo") { pref.logo = next; lsSet("bv-tv-logo", next ? "1" : "0"); }
      else if (row.id === "guides") {
        pref.guides = next;
        lsSet("bv-tv-guides", next ? "1" : "0");
        document.body.classList.toggle("guides-on", next);
      }
      else if (row.id === "sound") e.setSound(next);
      else if (row.id === "simple") e.setReadingMode(next ? "simple" : "hardcover");
      else if (row.id === "remember") e.setRemember(next);
      applyChrome();
      return;
    }
    if (row.kind === "cycle") {
      var id = cycle(row.options, String(row.get()), dir);
      if (row.id === "shelfView") e.setShelfView(id);
      else if (row.id === "cover") { e.setCoverSize(id); setTimeout(function () { try { window.dispatchEvent(new Event("resize")); } catch (e2) {} }, 40); }
      else if (row.id === "mode") e.setReadingMode(id);
      else if (row.id === "layout") e.setLayoutMode(id);
      else if (row.id === "tsize") { pref.tsize = id; lsSet("bv-tv-tsize", id); }
      else if (row.id === "slides") e.setSlideshow(parseInt(id, 10) || 0);
      else if (row.id === "showcase") { pref.showcase = id; lsSet("bv-tv-showcase", id); armShowcase(); }
      applyChrome();
    }
  }

  function seg(on) {
    return '<span class="tv-seg"><span class="' + (on ? "" : "on") + '">' + (on ? "Off" : "\u2713 Off") + '</span><span class="' + (on ? "on" : "") + '">' + (on ? "\u2713 On" : "On") + "</span></span>";
  }

  function renderList() {
    panel.innerHTML = "";
    var head = el("div", "tv-panel-head");
    head.innerHTML = '<span class="tv-icon"><img src="' + APP_ICON + '" alt=""></span><div><div class="tv-panel-name">BookVizion</div><div class="tv-panel-kicker">SETTINGS</div></div>';
    panel.appendChild(head);
    var back = el("button", "tv-btn tv-back" + (panelIndex < 0 ? " tv-focus" : ""), "\u2190  Back to Bookshelf");
    back.type = "button";
    back.addEventListener("click", function () { backToShelf(); });
    panel.appendChild(back);
    var scroll = el("div", "tv-scroll");
    var rows = rowDefs();
    var group = "";
    var focusables = [back];
    if (panelView === "picks") {
      var picks = el("div", "tv-picks");
      var keys = PLATE_KEYS;
      keys.forEach(function (k, i) {
        var b = el("button", "tv-pick" + (i === pickIndex ? " tv-focus" : ""));
        b.type = "button";
        b.innerHTML = '<img alt="" src="' + PLATES[k].url + '"><b>' + PLATES[k].label + "</b>";
        b.addEventListener("click", function () { choosePlate(k); });
        picks.appendChild(b);
      });
      scroll.appendChild(picks);
      panel.appendChild(scroll);
    } else {
      rows.forEach(function (row, i) {
        if (row.group !== group) {
          group = row.group;
          scroll.appendChild(el("div", "tv-group", group));
        }
        var line = el("div", "tv-row" + (i === panelIndex ? " tv-focus" : ""));
        line.setAttribute("data-row", row.id);
        var lab = el("span", "tv-lab", row.label);
        var val = el("span", "");
        if (row.kind === "toggle") val.innerHTML = seg(!!row.get());
        else if (row.kind === "slider") {
          val.className = "tv-slider";
          val.innerHTML = '<span class="tv-track"><span class="tv-fill" style="width:' + pref.dim + '%"></span><span class="tv-thumb" style="left:' + pref.dim + '%"></span></span><span class="tv-pct">' + pref.dim + "%</span>";
        } else if (row.kind === "open") val.innerHTML = '<span class="tv-go">' + row.get() + " \u203a</span>";
        else {
          var label = "";
          var cur = String(row.get());
          for (var n = 0; n < row.options.length; n++) if (row.options[n].id === cur) label = row.options[n].label;
          val.innerHTML = '<span class="tv-cycle"><span class="chev">\u2039</span>' + label + '<span class="chev">\u203a</span></span>';
        }
        line.appendChild(lab);
        line.appendChild(val);
        scroll.appendChild(line);
        focusables.push(line);
      });
      panel.appendChild(scroll);
    }
    var foot = el("div", "tv-foot");
    foot.appendChild(el("p", "tv-about", "About \u2014 BookVizion TV " + GOLD_VER));
    var exitBtn = el("button", "tv-btn quiet" + (panelView !== "picks" && panelIndex >= rows.length ? " tv-focus" : ""), "Exit app");
    exitBtn.type = "button";
    exitBtn.addEventListener("click", function () { openExit(); });
    foot.appendChild(exitBtn);
    panel.appendChild(foot);
    focusables.push(exitBtn);
    var target = panelView === "picks" ? panel.querySelectorAll(".tv-pick")[pickIndex] : (panelIndex < 0 ? back : (panelIndex >= rows.length ? exitBtn : scroll.querySelector(".tv-row.tv-focus")));
    if (target && target.scrollIntoView) target.scrollIntoView({ block: "nearest" });
    panel._focusables = focusables;
    panel._rows = rows;
  }

  function openPanel() {
    mode = "panel";
    panelView = "list";
    panelIndex = 0;
    root.classList.add("tv-panel");
    renderList();
    bumpHint();
  }
  function closePanel() {
    root.classList.remove("tv-panel");
    mode = document.body.classList.contains("shelf-open") ? "shelf" : "read";
    paintShelfFocus();
  }
  function backToShelf() {
    var e = eng();
    closePanel();
    if (e && e.openShelf && !document.body.classList.contains("shelf-open")) e.openShelf();
    mode = "shelf";
    paintShelfFocus();
  }
  function openPicker() {
    panelView = "picks";
    pickIndex = PLATE_KEYS.indexOf(pref.backdrop);
    if (pickIndex < 0) pickIndex = 0;
    renderList();
  }
  function choosePlate(k) {
    pref.backdrop = k;
    lsSet("bv-tv-backdrop", k);
    applyChrome();
    panelView = "list";
    renderList();
  }
  function openExit() {
    mode = "exit";
    exitIndex = 1;
    root.classList.add("tv-exit");
    paintExit();
  }
  function paintExit() {
    exitBox.innerHTML = "";
    var card = el("div", "tv-card");
    card.appendChild(el("h3", "", "Exit BookVizion?"));
    var actions = el("div", "tv-card-actions");
    var go = el("button", "tv-btn quiet" + (exitIndex === 0 ? " tv-focus" : ""), "Exit");
    var stay = el("button", "tv-btn" + (exitIndex === 1 ? " tv-focus" : ""), "Stay");
    go.type = "button";
    stay.type = "button";
    go.addEventListener("click", doExit);
    stay.addEventListener("click", function () { root.classList.remove("tv-exit"); mode = "panel"; });
    actions.appendChild(go);
    actions.appendChild(stay);
    card.appendChild(actions);
    exitBox.appendChild(card);
  }
  function doExit() {
    root.classList.remove("tv-exit");
    var msg = { source: "bookvizion-library", type: "bookvizion-exit" };
    try { window.postMessage(msg, "*"); } catch (e) {}
    try { if (window.parent && window.parent !== window) window.parent.postMessage(msg, "*"); } catch (e2) {}
    try { if (window.BookVizionTV && typeof window.BookVizionTV.exit === "function") window.BookVizionTV.exit(); } catch (e3) {}
    mode = "panel";
  }

  function placeLine(id) {
    try {
      var v = localStorage.getItem("fb-place:book:" + id);
      if (v === null || v === "") return "Not started";
      var n = parseInt(v, 10);
      if (!isFinite(n) || n <= 0) return "Where you left off: the cover";
      return "Where you left off: spread " + (n + 1);
    } catch (e) { return ""; }
  }
  function openInfo() {
    var nodes = books();
    var cur = nodes[shelfCol];
    if (!cur) return;
    var id = cur.getAttribute("data-book") || "";
    var title = "";
    var open = cur.querySelector(".sbookOpen");
    if (open) title = (open.getAttribute("aria-label") || "").replace(/^Open\s+/, "");
    var author = cur.getAttribute("data-author") || "";
    var status = (cur.getAttribute("data-status") || "").replace(/-/g, " ");
    mode = "info";
    root.classList.add("tv-info");
    info.innerHTML = "";
    var card = el("div", "tv-card");
    card.appendChild(el("h3", "", title));
    if (author) card.appendChild(el("p", "", author));
    if (status) card.appendChild(el("p", "muted", status));
    card.appendChild(el("p", "muted", placeLine(id)));
    card.appendChild(el("p", "muted", "Back closes"));
    info.appendChild(card);
  }
  function closeInfo() { root.classList.remove("tv-info"); mode = "shelf"; }

  /* ---- Reader bar ----
     Up from a page (or from the thumbnail strip) opens one bar and lands on Text.
     Left/Right stay inside it: Text, then the slideshow Pause. Select activates.
     Text toggles the sheet and hands focus back to the page. Down or Back also returns to the page.
     The native gear is shelf-only; this bar never walks to it. */
  var barIndex = 0;
  function barItems() { return [{ id: "text", el: barText }, { id: "pause", el: barPause }]; }
  function paintBar() {
    var list = barItems();
    if (barIndex > list.length - 1) barIndex = list.length - 1;
    if (barIndex < 0) barIndex = 0;
    list.forEach(function (it, i) { it.el.classList.toggle("tv-focus", i === barIndex); });
    var e = eng();
    var paused = !!(e && e.slidePaused && e.slidePaused());
    barPause.setAttribute("aria-pressed", paused ? "true" : "false");
    root.classList.add("tv-bar");
  }
  function enterBar() {
    barIndex = 0;
    mode = "bar";
    dropPageFocus();
    paintBar();
  }
  function exitBar() {
    barItems().forEach(function (it) { it.el.classList.remove("tv-focus"); });
    root.classList.remove("tv-bar");
    mode = "read";
    dropPageFocus();
    setTimeout(dropPageFocus, 150);
  }
  function zoomIsUp() { var e = eng(); return !!(e && e.zoomOpen && e.zoomOpen()); }
  function dropPageFocus() { var a = document.activeElement; if (a && a !== document.body && typeof a.blur === "function") a.blur(); }
  window.__bvGearReturn = function (how) {
    if (document.body.classList.contains("shelf-open")) return "no";
    dropPageFocus(); setTimeout(dropPageFocus, 150);
    if (how === "left") enterBar();
    else exitBar();
    return "yes";
  };
  /* The wrapper hides its gear off the shelf. A wrapper without this call keeps the old always-on gear. */
  function syncGear() {
    var onShelf = !!(document.body && document.body.classList.contains("shelf-open"));
    try {
      if (window.BookVizionAndroid && window.BookVizionAndroid.setOnShelf) window.BookVizionAndroid.setOnShelf(onShelf);
    } catch (eGear) {}
  }
  /* One rect per rendered line. Element.getClientRects() is the whole block, so a straddling paragraph would be thrown out in one piece. */
  function lineRects(el) {
    var out = [];
    if (!el || !document.createRange) return out;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var text = node.textContent || "";
      if (!text.length) continue;
      var range = document.createRange();
      range.setStart(node, 0);
      range.setEnd(node, text.length);
      var rects = range.getClientRects();
      for (var i = 0; i < rects.length; i++) out.push(rects[i]);
      range.detach();
    }
    return out;
  }
  /* The sheet cap is 62vh. The fold is the body edge, and never below the reader hint, so the hint does not sit on a line. Any line that straddles that fold is pushed fully below it. Runs again when the page text arrives and when Noto Serif finishes swapping in, because the first measure is often the fallback face. #textBody keeps overflow-y:auto. */
  function snapTextFold() {
    var sheet = document.getElementById("textSheet");
    var body = document.getElementById("textBody");
    if (!sheet || !body) return;
    var cap = window.innerHeight * 0.62;
    var chromeH = 0;
    var kids = sheet.children;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] === body) continue;
      chromeH += kids[i].getBoundingClientRect().height;
    }
    var cs = window.getComputedStyle(body);
    var padT = parseFloat(cs.paddingTop) || 0;
    var padB = parseFloat(cs.paddingBottom) || 0;
    var border = parseFloat(window.getComputedStyle(sheet).borderTopWidth) || 0;
    var hint = document.getElementById("tvHintRead");
    var visible = window.innerHeight;
    if (window.visualViewport && window.visualViewport.height) visible = Math.min(visible, window.visualViewport.height);
    /* The sheet is position:fixed, but a transformed ancestor on the TV makes that stick to a box taller than the screen, so the fold lands below the picture. Lift it until its bottom sits on the visible bottom. */
    var sheetBox = sheet.getBoundingClientRect();
    if (sheetBox.bottom > visible + 1 && sheetBox.height > 1) {
      var curBottom = parseFloat(sheet.style.bottom) || 0;
      sheet.style.bottom = (curBottom + (sheetBox.bottom - visible)) + "px";
      sheetBox = sheet.getBoundingClientRect();
    }
    var viewBottom = visible;
    if (hint && window.getComputedStyle(hint).display !== "none") {
      var hr = hint.getBoundingClientRect();
      if (hr.height > 0 && hr.top > 80) viewBottom = hr.top - 8;
    }
    var contentMax = cap - chromeH - border - padT - padB;
    if (!(contentMax > 40)) contentMax = 40;
    body.style.maxHeight = contentMax + "px";
    var blocks = body.querySelectorAll(".tblockText, .tblockHead, .tmuted");
    if (!blocks.length) return;
    var guard = 0;
    while (guard < 6) {
      guard++;
      var padEdge = body.getBoundingClientRect().top + body.clientHeight - padB;
      var edge = padEdge < viewBottom ? padEdge : viewBottom;
      var cut = padEdge > viewBottom + 0.5 ? (padEdge - viewBottom) : 0;
      for (var b = 0; b < blocks.length; b++) {
        var rects = lineRects(blocks[b]);
        for (var r = 0; r < rects.length; r++) {
          var box = rects[r];
          if (box.height < 1) continue;
          if (box.top < edge - 0.5 && box.bottom > edge + 0.5) {
            var shrink = edge - box.top + 1;
            if (shrink > cut) cut = shrink;
          }
        }
      }
      if (cut <= 0.5) break;
      var cur = parseFloat(body.style.maxHeight) || contentMax;
      var next = Math.max(40, cur - cut);
      if (next >= cur - 0.5) break;
      body.style.maxHeight = next + "px";
    }
    try {
      console.log("BVFOLD " + JSON.stringify({
        ih: window.innerHeight,
        vh: window.visualViewport ? window.visualViewport.height : 0,
        chromeH: Math.round(chromeH),
        contentMax: Math.round(contentMax),
        max: body.style.maxHeight,
        client: body.clientHeight,
        scroll: body.scrollHeight,
        top: Math.round(body.getBoundingClientRect().top),
        viewBottom: Math.round(viewBottom)
      }));
    } catch (eFold) {}
  }

  function railButtons() { return Array.prototype.slice.call(document.querySelectorAll("#strip .tcard")); }
  function paintRail() {
    var buttons = railButtons();
    if (!buttons.length) return;
    if (railIndex > buttons.length - 1) railIndex = buttons.length - 1;
    buttons.forEach(function (b, i) { b.classList.toggle("tv-focus", i === railIndex); });
    if (buttons[railIndex] && buttons[railIndex].scrollIntoView) buttons[railIndex].scrollIntoView({ inline: "center", block: "nearest" });
  }
  function openRail() {
    var e = eng();
    if (!e || !e.pagesOpen || e.pagesOpen()) { mode = "rail"; root.classList.add("tv-rail"); paintRail(); return; }
    e.togglePages();
    setTimeout(function () {
      var buttons = railButtons();
      railIndex = 0;
      for (var i = 0; i < buttons.length; i++) if (buttons[i].classList.contains("now")) railIndex = i;
      mode = "rail";
      root.classList.add("tv-rail");
      paintRail();
    }, 40);
  }
  /* Sheet state for this book. sheetWant is true only after Select (or the Text button) opens it, and cleared when it is closed on purpose or when a book opens. The rail and the overview take it down without clearing it, so a sheet that was up comes back after them. A page turn leaves it up; the engine fills in that spread's words. Every book opens with the sheet down. */
  var sheetWant = false;
  function sheetOpenNow() {
    var ts = document.getElementById("textSheet");
    return !!(ts && ts.classList.contains("open") && !document.body.classList.contains("shelf-open"));
  }
  function closeSheetTv() { var en = eng(); try { if (en && en.closeText) en.closeText(); } catch (e6) {} dropPageFocus(); setTimeout(dropPageFocus, 150); }
  /* Select while reading. The header Text button is the toggle; this press fires it without walking the chrome row. */
  function toggleText() {
    var tb = document.getElementById("textBtn");
    if (!tb || tb.hidden) return false;
    var en = eng();
    try { if (en && en.setTextMode) en.setTextMode("sheet"); } catch (e7) {}
    tb.click();
    dropPageFocus();
    setTimeout(dropPageFocus, 150);
    return true;
  }
  /* Up/Down inside the open sheet scroll its text; true when the key was used (the sheet overflows and has room that way) */
  function sheetScroll(dir) {
    var tb = document.getElementById("textBody");
    if (!tb || tb.scrollHeight <= tb.clientHeight + 2) return false;
    if (dir < 0 && tb.scrollTop <= 1) return false;
    if (dir > 0 && tb.scrollTop + tb.clientHeight >= tb.scrollHeight - 1) return false;
    tb.scrollTop += dir * Math.max(60, Math.round(tb.clientHeight * 0.6));
    return true;
  }
  /* The rail and the overview take the text sheet down with them; it comes back once the reader does, if it was open. */
  function sheetBack() {
    if (!sheetWant) return;
    setTimeout(function () {
      var en = eng();
      if (!en || document.body.classList.contains("shelf-open") || !sheetWant) return;
      var sh = document.getElementById("sheet"), ov = document.getElementById("overviewView");
      if ((sh && sh.classList.contains("open")) || (ov && !ov.hidden)) return;
      var ts = document.getElementById("textSheet");
      if (ts && ts.classList.contains("open")) return;
      try { en.setTextMode("sheet"); en.openText(); } catch (e5) {}
    }, 700);
  }
  function closeRail() {
    var e = eng();
    if (e && e.pagesOpen && e.pagesOpen()) e.togglePages();
    mode = "read";
    root.classList.remove("tv-rail");
    sheetBack();
  }

  /* ---- View All Spreads (the full overview), by remote ----
     Down in the page rail opens it. Arrows move a gold ring over the spread cards (nearest card in that direction), Select jumps the reader to that spread, Back closes it and leaves the reader exactly where it was. The overview's own mouse controls stay in the page; none of them are needed here. */
  var ovIndex = 0;
  function ovIsOpen() { var v = document.getElementById("overviewView"); return !!(v && !v.hidden); }
  function ovCardList() { return Array.prototype.slice.call(document.querySelectorAll("#ovCards .ovCard")); }
  function paintOv() {
    var cards = ovCardList();
    if (!cards.length) return;
    if (ovIndex > cards.length - 1) ovIndex = cards.length - 1;
    if (ovIndex < 0) ovIndex = 0;
    cards.forEach(function (c, i) { c.classList.toggle("tv-focus", i === ovIndex); });
    var c = cards[ovIndex];
    var sc = document.getElementById("ovScroll");
    if (sc && c) {
      var cr = c.getBoundingClientRect(), sr = sc.getBoundingClientRect();
      if (cr.top < sr.top + 8) sc.scrollTop -= (sr.top + 8 - cr.top);
      else if (cr.bottom > sr.bottom - 8) sc.scrollTop += (cr.bottom - sr.bottom + 8);
    }
  }
  function openOverviewTv() {
    var btn = document.getElementById("ovOpenBtn");
    if (!btn) return;
    root.classList.remove("tv-rail");
    btn.click();
    mode = "overview";
    root.classList.add("tv-ov");
    ovIndex = 0;
    var tries = 0;
    (function settle() {
      var cards = ovCardList();
      if (!cards.length && tries++ < 20) { setTimeout(settle, 50); return; }
      for (var i = 0; i < cards.length; i++) if (cards[i].classList.contains("here")) ovIndex = i;
      dropPageFocus();
      paintOv();
    })();
  }
  function closeOverviewTv() {
    var b = document.getElementById("ovClose");
    ovCardList().forEach(function (c) { c.classList.remove("tv-focus"); });
    if (b && ovIsOpen()) b.click();
    root.classList.remove("tv-ov");
    mode = "read";
    dropPageFocus(); setTimeout(dropPageFocus, 150);
    sheetBack();
  }
  function ovMove(key) {
    var cards = ovCardList();
    if (!cards.length) return;
    var cur = cards[ovIndex].getBoundingClientRect();
    var cx = cur.left + cur.width / 2, cy = cur.top + cur.height / 2;
    var best = -1, bestScore = 1e9;
    cards.forEach(function (c, i) {
      if (i === ovIndex) return;
      var r = c.getBoundingClientRect();
      var dx = (r.left + r.width / 2) - cx, dy = (r.top + r.height / 2) - cy;
      var main, cross;
      if (key === "ArrowRight") { main = dx; cross = Math.abs(dy); }
      else if (key === "ArrowLeft") { main = -dx; cross = Math.abs(dy); }
      else if (key === "ArrowDown") { main = dy; cross = Math.abs(dx); }
      else { main = -dy; cross = Math.abs(dx); }
      if (main <= 4) return;
      var score = main + cross * 3;
      if (score < bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) ovIndex = best;
  }
  function ovSelectTv() {
    var cards = ovCardList();
    var c = cards[ovIndex];
    if (!c) return;
    /* a card opens the spread big; its "Open in reader" jump is the app's own way to land the reader on that spread */
    c.click();
    setTimeout(function () {
      var r = document.getElementById("lbOpenReader");
      if (r) r.click();
      cards.forEach(function (k) { k.classList.remove("tv-focus"); });
      root.classList.remove("tv-ov");
      mode = "read";
      dropPageFocus(); setTimeout(dropPageFocus, 150);
      sheetBack();
    }, 90);
  }

  function armShowcase() {
    if (showcaseTimer) clearTimeout(showcaseTimer);
    var mins = parseInt(pref.showcase, 10) || 0;
    if (!mins) return;
    showcaseTimer = setTimeout(function () {
      if (document.body.classList.contains("shelf-open") && mode === "shelf" && !onSettings) {
        var nodes = books();
        if (nodes.length) {
          shelfCol = (shelfCol + 1) % nodes.length;
          window.__bvTvFocusId = nodes[shelfCol].getAttribute("data-book");
          paintShelfFocus();
        }
      }
      armShowcase();
    }, mins * 60 * 1000);
  }

  function showChrome() {
    root.classList.add("tv-chrome");
    if (window.__bvChromeTimer) clearTimeout(window.__bvChromeTimer);
    window.__bvChromeTimer = setTimeout(function () { root.classList.remove("tv-chrome"); }, 4000);
  }

  function backOneLevel() {
    if (mode === "exit") {
      root.classList.remove("tv-exit");
      mode = "panel";
      return;
    }
    if (mode === "panel" && panelView === "picks") {
      panelView = "list";
      renderList();
      return;
    }
    if (mode === "panel") closePanel();
  }

  // The wrapper asks __bvAct("back") and finishes the app when the shelf
  // is open. Answer first while a panel level is up, so Back closes that
  // level and the activity stays.
  var bvActImpl = window.__bvAct;
  try {
    Object.defineProperty(window, "__bvAct", {
      configurable: true,
      get: function () { return bvActImpl; },
      set: function (fn) {
        bvActImpl = function (act) {
          if (act === "back" && (mode === "panel" || mode === "exit")) {
            backOneLevel();
            return "panel";
          }
          if (act === "back" && (mode === "overview" || ovIsOpen())) {
            closeOverviewTv();
            return "overview";
          }
          if (act === "back" && zoomIsUp()) {
            eng().zoomClose();
            exitBar();
            return "zoom";
          }
          if (act === "back" && !document.body.classList.contains("shelf-open") && (function () { var r = document.getElementById("sheet"); return !!(r && r.classList.contains("open")); })()) {
            /* the wrapper sends Back through here, not as a key: with the page rail up it closes the rail and nothing else */
            closeRail();
            return "rail";
          }
          if (act === "back" && mode === "bar") {
            exitBar();
            return "bar";
          }
          if (act === "back" && sheetOpenNow()) {
            closeSheetTv();
            return "text";
          }
          return typeof fn === "function" ? fn(act) : "noop";
        };
      }
    });
  } catch (err) {}

  function isMenuKey(e) {
    return e.key === "ContextMenu" || e.keyCode === 82 || e.key === "F1";
  }
  function isBackKey(e) {
    return e.key === "Escape" || e.key === "Backspace" || e.key === "BrowserBack" || e.key === "GoBack" || e.keyCode === 4;
  }

  function onKey(e) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    bumpHint();
    showChrome();
    if (isMenuKey(e)) {
      e.preventDefault();
      e.stopPropagation();
      if (!document.body.classList.contains("shelf-open")) return;
      if (mode === "info") closeInfo();
      openPanel();
      return;
    }
    if (mode === "exit") {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { exitIndex = exitIndex ? 0 : 1; paintExit(); }
      else if (e.key === "Enter") { if (exitIndex === 0) doExit(); else { root.classList.remove("tv-exit"); mode = "panel"; } }
      else if (isBackKey(e)) { backOneLevel(); }
      else return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (mode === "info") {
      if (isBackKey(e) || e.key === "Enter") { closeInfo(); e.preventDefault(); e.stopPropagation(); }
      return;
    }
    if (mode === "panel") {
      var rows = panel._rows || [];
      if (panelView === "picks") {
        if (e.key === "ArrowLeft") pickIndex = Math.max(0, pickIndex - 1);
        else if (e.key === "ArrowRight") pickIndex = Math.min(PLATE_KEYS.length - 1, pickIndex + 1);
        else if (e.key === "Enter") choosePlate(PLATE_KEYS[pickIndex]);
        else if (isBackKey(e)) { backOneLevel(); }
        else return;
        if (panelView === "picks") renderList();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.key === "ArrowDown") {
        if (panelIndex < rows.length) panelIndex++;
      } else if (e.key === "ArrowUp") {
        if (panelIndex >= 0) panelIndex--;
      } else if (e.key === "ArrowLeft") {
        if (panelIndex >= 0 && panelIndex < rows.length) changeRow(rows[panelIndex], -1);
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        if (panelIndex < 0) { if (e.key === "Enter") backToShelf(); e.preventDefault(); e.stopPropagation(); return; }
        if (panelIndex >= rows.length) { if (e.key === "Enter") openExit(); e.preventDefault(); e.stopPropagation(); return; }
        if (e.key === "Enter" && rows[panelIndex] && rows[panelIndex].kind === "open") openPicker();
        else if (e.key === "Enter" && rows[panelIndex] && rows[panelIndex].kind === "toggle") changeRow(rows[panelIndex], 1);
        else if (e.key === "ArrowRight") changeRow(rows[panelIndex], 1);
        else return;
      } else if (isBackKey(e)) { backOneLevel(); }
      else return;
      renderList();
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (mode === "overview" || ovIsOpen()) {
      mode = "overview";
      if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") { ovMove(e.key); paintOv(); }
      else if (e.key === "Enter") { if (!e.repeat) ovSelectTv(); }
      else if (isBackKey(e)) closeOverviewTv();
      else return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    var sheetEl = document.getElementById("sheet");
    var railUp = !!(sheetEl && sheetEl.classList.contains("open") && !document.body.classList.contains("shelf-open"));
    if (mode === "rail" && !railUp) mode = "read";
    if (railUp) {
      mode = "rail";
      root.classList.add("tv-rail");
      var buttons = railButtons();
      if (e.key === "ArrowRight") railIndex = Math.min(buttons.length - 1, railIndex + 1);
      else if (e.key === "ArrowLeft") railIndex = Math.max(0, railIndex - 1);
      else if (e.key === "Enter" && buttons[railIndex]) {
        buttons[railIndex].click();
        /* the jump closes the rail; hand the remote straight back to the page so the next Left/Right turns pages */
        root.classList.remove("tv-rail");
        mode = "read";
        dropPageFocus();
        sheetBack();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      else if (e.key === "ArrowDown") { openOverviewTv(); e.preventDefault(); e.stopPropagation(); return; }
      else if (e.key === "ArrowUp") {
        closeRail();
        enterBar();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      else if (isBackKey(e)) closeRail();
      else return;
      paintRail();
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (document.body.classList.contains("shelf-open") && is3d() && !onSettings && (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Enter")) {
      // 3D shelf: Left/Right walk the books along the plank, Select pulls the focused one into the reader. Up still reaches SETTINGS below.
      mode = "shelf";
      var e3 = eng();
      if (e.key === "Enter") { if (!e.repeat) e3.s3Open(); }
      else e3.s3Step(e.key === "ArrowRight" ? 1 : -1);
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (document.body.classList.contains("shelf-open")) {
      mode = "shelf";
      var nodes = books();
      if (e.key === "ArrowRight" && !onSettings) { shelfCol = Math.min(nodes.length - 1, shelfCol + 1); window.__bvTvFocusId = nodes[shelfCol] && nodes[shelfCol].getAttribute("data-book"); }
      else if (e.key === "ArrowLeft" && !onSettings) { shelfCol = Math.max(0, shelfCol - 1); window.__bvTvFocusId = nodes[shelfCol] && nodes[shelfCol].getAttribute("data-book"); }
      else if (e.key === "ArrowUp") {
        if (!onSettings) onSettings = true;
        else openPanel();
      } else if (e.key === "ArrowDown") {
        if (onSettings) onSettings = false;
      } else if (e.key === "Enter") {
        if (onSettings) { openPanel(); e.preventDefault(); e.stopPropagation(); return; }
        if (!e.repeat) {
          holdFired = false;
          clearTimeout(holdTimer);
          holdTimer = setTimeout(function () { holdFired = true; openInfo(); }, 600);
        }
        e.preventDefault();
        e.stopPropagation();
        return;
      } else return;
      paintShelfFocus();
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (zoomIsUp()) {
      mode = "zoom";
      var ez = eng();
      if (e.key === "Enter") { if (!e.repeat) ez.zoomStep(); }
      else if (e.key === "ArrowRight") ez.zoomNudge(-90, 0);
      else if (e.key === "ArrowLeft") ez.zoomNudge(90, 0);
      else if (e.key === "ArrowDown") ez.zoomNudge(0, -90);
      else if (e.key === "ArrowUp") ez.zoomNudge(0, 90);
      else if (isBackKey(e)) { ez.zoomClose(); exitBar(); }
      else return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (mode === "bar") {
      var items = barItems();
      var cur = items[barIndex];
      if (e.key === "ArrowLeft") { barIndex = Math.max(0, barIndex - 1); paintBar(); }
      else if (e.key === "ArrowRight") { barIndex = Math.min(items.length - 1, barIndex + 1); paintBar(); }
      else if (e.key === "Enter" && cur && cur.id === "text") {
        if (!e.repeat) { toggleText(); exitBar(); }
      }
      else if (e.key === "Enter" && cur && cur.id === "pause") {
        if (!e.repeat) {
          var ep = eng();
          try { if (ep && ep.toggleSlidePause) ep.toggleSlidePause(); } catch (errPause) {}
          paintBar();
        }
      }
      else if (e.key === "ArrowDown" || isBackKey(e)) { exitBar(); }
      else return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    mode = "read";
    if ((e.key === "ArrowUp" || e.key === "ArrowDown") && sheetOpenNow() && sheetScroll(e.key === "ArrowDown" ? 1 : -1)) { e.preventDefault(); e.stopPropagation(); return; }
    if (isBackKey(e) && sheetOpenNow()) { closeSheetTv(); e.preventDefault(); e.stopPropagation(); return; }
    /* Select is the Text button: one press raises this spread's sheet, the same press drops it. */
    if (e.key === "Enter" && !e.repeat && toggleText()) { e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === "ArrowUp") { enterBar(); e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === "ArrowDown") { openRail(); e.preventDefault(); e.stopPropagation(); }
    else if (isBackKey(e)) {
      var e2 = eng();
      if (e2 && e2.openShelf) e2.openShelf();
      mode = "shelf";
      e.preventDefault();
      e.stopPropagation();
    }
  }
  function onKeyUp(e) {
    if (e.key !== "Enter" || mode !== "shelf" || onSettings || is3d()) return;
    clearTimeout(holdTimer);
    if (holdFired) { e.preventDefault(); e.stopPropagation(); return; }
    var nodes = books();
    var btn = nodes[shelfCol] && nodes[shelfCol].querySelector(".sbookOpen");
    if (btn) btn.click();
  }

  document.addEventListener("keydown", onKey, true);
  document.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("bookvizion-menu", function () {
    if (document.body.classList.contains("shelf-open")) openPanel();
  });

  function boot() {
    if (booted) return;
    booted = true;
    var e = eng();
    if (!pref.guides) document.body.classList.remove("guides-on");
    else document.body.classList.add("guides-on");
    applyChrome();
    paintShelfFocus();
    bumpHint();
    armShowcase();
    artFirst();
    /* A book always opens on the art. The shelf clears a sheet that was up; opening the book does not bring it back. */
    if (window.MutationObserver) {
      var wasShelf = document.body.classList.contains("shelf-open");
      new MutationObserver(function () {
        var nowShelf = document.body.classList.contains("shelf-open");
        if (nowShelf === wasShelf) return;
        wasShelf = nowShelf;
        sheetWant = false;
        artFirst();
        if (nowShelf) {
          if (mode === "bar") exitBar();
          mode = "shelf";
        } else {
          if (mode === "bar") exitBar();
          mode = "read";
          dropPageFocus();
          setTimeout(dropPageFocus, 150);
        }
        applyChrome();
      }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }
    /* Track how the sheet closed: by Jon (Text button, X, Back, swipe) it stays closed; taken down by the rail or overview it is remembered as wanted. */
    var tsEl = document.getElementById("textSheet"), tsBody = document.getElementById("textBody"), tsWasOpen = false;
    if (tsEl && window.MutationObserver) {
      new MutationObserver(function () {
        var open = tsEl.classList.contains("open");
        if (open === tsWasOpen) return;
        tsWasOpen = open;
        if (open) {
          sheetWant = true;
          snapTextFold();
          if (window.requestAnimationFrame) requestAnimationFrame(snapTextFold);
          return;
        }
        tsEl.style.bottom = "";
        var sh = document.getElementById("sheet");
        var system = document.body.classList.contains("shelf-open") || (sh && sh.classList.contains("open")) || ovIsOpen();
        if (!system) sheetWant = false;
      }).observe(tsEl, { attributes: true, attributeFilter: ["class"] });
    }
    /* a turned page shows its own text from the top, then the fold is measured against the lines that just arrived */
    if (tsBody && window.MutationObserver) new MutationObserver(function () {
      tsBody.scrollTop = 0;
      snapTextFold();
      if (window.requestAnimationFrame) requestAnimationFrame(snapTextFold);
    }).observe(tsBody, { childList: true });
    /* html[data-bv-book] names the open book, so tv.css can treat a book whose page art carries its own gutter bleed (Santa) differently. */
    function syncBookAttr() {
      var en = eng(), id = "";
      try { id = (en && en.currentId && en.currentId()) || ""; } catch (e4) {}
      if (document.documentElement.getAttribute("data-bv-book") !== id) document.documentElement.setAttribute("data-bv-book", id);
    }
    syncBookAttr();
    if (window.MutationObserver) {
      var ctr = document.getElementById("counter");
      if (ctr) new MutationObserver(syncBookAttr).observe(ctr, { childList: true, characterData: true, subtree: true });
      new MutationObserver(syncBookAttr).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }
  }
  window.addEventListener("resize", function () { snapTextFold(); });
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { snapTextFold(); });
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(function () { snapTextFold(); });
  window.addEventListener("bv-engine-ready", boot);
  var tries = 0;
  function waitEngine() {
    if (window.__bvEngine) { boot(); return; }
    if (tries++ < 80) setTimeout(waitEngine, 50);
  }
  waitEngine();
})();

/* Shelf-ready signal for the Fire TV wrapper (1.0.9+): its native loading screen stays up until the shelf is on screen with its covers.
   The wrapper exposes window.BookVizionAndroid.shelfReady(); on any other host this is a no-op. Fires once, with a 12 s ceiling. */
(function () {
  var fired = false, started = performance.now();
  function fire() {
    if (fired) return;
    fired = true;
    window.__bvShelfReadyAt = Math.round(performance.now());
    try { console.info("BVTIMING shelfReady " + window.__bvShelfReadyAt + " dcl=" + Math.round((performance.getEntriesByType("navigation")[0] || {}).domContentLoadedEventEnd || 0)); } catch (e0) {}
    setTimeout(function () { if (window.__bvPreloadPlates) window.__bvPreloadPlates(); }, 700);
    try { if (window.BookVizionAndroid && window.BookVizionAndroid.shelfReady) window.BookVizionAndroid.shelfReady(); } catch (err) {}
  }
  var seen = {};
  function seenLog(k) { if (!seen[k]) { seen[k] = 1; try { console.info("BVTIMING " + k + " " + Math.round(performance.now())); } catch (e1) {} } }
  function ready() {
    if (!document.body || !document.body.classList.contains("shelf-open")) return false;
    seenLog("shelfOpen");
    var row = document.querySelector("#shelfRows .shelfRow");
    if (!row) return false;
    var box = row.getBoundingClientRect();
    if (box.width < 8 || box.height < 8) return false;
    var imgs = document.querySelectorAll("#shelfRows .sbook img");
    if (!imgs.length) return false;
    for (var i = 0; i < imgs.length; i++) if (!(imgs[i].complete && imgs[i].naturalWidth)) return false;
    return true;
  }
  (function poll() {
    if (fired) return;
    if (ready() || performance.now() - started > 12000 + 0 && document.body && document.body.classList.contains("shelf-open")) { requestAnimationFrame(function () { requestAnimationFrame(fire); }); return; }
    setTimeout(poll, 120);
  })();
})();
