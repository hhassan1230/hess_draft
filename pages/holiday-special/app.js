(function () {
  "use strict";

  var EPISODES = window.HOLIDAY_EPISODES || [];
  var STORE_KEY = "holiday-special:tape:v1";
  var GENRE_LABEL = { sitcom: "Sitcom", drama: "Drama", cartoon: "Cartoon", variety: "Variety" };
  var HOLIDAY_LABEL = { christmas: "Christmas", hanukkah: "Hanukkah", chrismukkah: "Chrismukkah", festivus: "Festivus", kwanzaa: "Kwanzaa", "new-year": "New Year's", winter: "Winter break" };
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var $ = function (id) { return document.getElementById(id); };
  var form = $("controls");
  var q = $("q");
  var results = $("results");
  var empty = $("empty");
  var summary = $("result-summary");
  var dialog = $("tape-dialog");

  // Search normalisation: case, accents, apostrophes and punctuation all fold away,
  // so "pokemon", "twas" and "x men" find "Pokémon", "'Twas" and "X-Men".
  function norm(s) {
    return String(s || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[’'`´.]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  EPISODES.forEach(function (e) {
    var d = new Date(e.aired + "T12:00:00");
    e._date = d;
    e._year = d.getFullYear();
    e._hay = norm([e.show, e.title, e.network, GENRE_LABEL[e.genre], (e.holidays || []).map(function (h) { return HOLIDAY_LABEL[h]; }).join(" "), e.blurb, e.aka || "", e.standalone ? "TV specials" : ""].join(" "));
    e._hayCompact = e._hay.replace(/ /g, "");
  });

  /* ---------- Shows: one card each, led by a featured episode ---------- */
  // HOLIDAY_FEATURED (featured.js) holds the researched pick, rationale and sources per multi-episode show.
  var FEATURED = window.HOLIDAY_FEATURED || {};
  var SHOWS = {}, SHOW_BY_SLUG = {};
  EPISODES.forEach(function (e) {
    var sh = SHOWS[e.show];
    if (!sh) { sh = SHOWS[e.show] = { name: e.show, slug: norm(e.show).replace(/ /g, "-"), eps: [] }; SHOW_BY_SLUG[sh.slug] = sh; }
    sh.eps.push(e);
  });
  Object.keys(SHOWS).forEach(function (k) {
    var sh = SHOWS[k], f = FEATURED[k];
    sh.eps.sort(function (a, b) { return a._date - b._date; });
    var pick = f && sh.eps.filter(function (e) { return e.id === f.pick; })[0];
    sh.featured = pick || sh.eps[0];
    sh.info = pick ? f : null;
    // Featured first, then the rest in the order they aired.
    sh.order = [sh.featured].concat(sh.eps.filter(function (e) { return e !== sh.featured; }));
  });
  function showOf(e) { return SHOWS[e.show]; }

  /* ---------- Original show stamps (the artwork lives in show-marks.svg) ---------- */
  var SHOW_MARK = {
    "Martin": "mic",
    "The King of Queens": "parcel",
    "Seinfeld": "pole",
    "Everybody Loves Raymond": "house",
    "Friends": "couch",
    "Frasier": "headphones",
    "The Fresh Prince of Bel-Air": "sneaker",
    "Family Matters": "glasses",
    "That '70s Show": "record",
    "Scrubs": "medical",
    "Malcolm in the Middle": "gamepad",
    "Arrested Development": "banana",
    "The Office": "stapler",
    "30 Rock": "studio",
    "Community": "pencil",
    "The West Wing": "columns",
    "ER": "pulse",
    "Northern Exposure": "mountains",
    "Beverly Hills, 90210": "palm",
    "My So-Called Life": "notebook",
    "Buffy the Vampire Slayer": "moon",
    "The X-Files": "saucer",
    "Ally McBeal": "scales",
    "Touched by an Angel": "halo",
    "Gilmore Girls": "coffee",
    "Dawson's Creek": "dock",
    "Smallville": "barn",
    "The O.C.": "menorah",
    "Grey's Anatomy": "medical",
    "House": "pill",
    "Supernatural": "road",
    "Doctor Who": "clock",
    "Batman: The Animated Series": "city",
    "The New Batman Adventures": "arch",
    "Animaniacs": "film",
    "X-Men: The Animated Series": "helix",
    "The Tick": "spoon",
    "Pinky and the Brain": "mouse",
    "Pokémon": "compass",
    "Johnny Bravo": "sunglasses",
    "Dexter's Laboratory": "flask",
    "Ed, Edd n Eddy": "jar",
    "The Powerpuff Girls": "stars",
    "X-Men: Evolution": "wing",
    "The Simpsons": "donut",
    "Rugrats": "bottle",
    "Doug": "notebook",
    "Hey Arnold!": "stoop",
    "Recess": "bell",
    "SpongeBob SquarePants": "jellyfish",
    "Kim Possible": "pager",
    "Arthur": "book",
    "South Park": "mittens",
    "Futurama": "rocket",
    "King of the Hill": "grill",
    "I Love Lucy": "grapes",
    "The Honeymooners": "bus",
    "The Andy Griffith Show": "badge",
    "The Dick Van Dyke Show": "ottoman",
    "The Twilight Zone": "spiral",
    "Bewitched": "broom",
    "The Beverly Hillbillies": "truck",
    "The Mary Tyler Moore Show": "hat",
    "All in the Family": "chairs",
    "The Bob Newhart Show": "couch",
    "The Jeffersons": "key",
    "M*A*S*H": "medical",
    "Taxi": "taxi",
    "WKRP in Cincinnati": "radio",
    "Cheers": "stool",
    "The Golden Girls": "cake",
    "Night Court": "gavel",
    "Moonlighting": "moon",
    "Married... with Children": "coach",
    "The Wonder Years": "book",
    "NewsRadio": "headphones",
    "3rd Rock from the Sun": "planet",
    "Home Improvement": "hammer",
    "Wings": "plane",
    "Roseanne": "apron",
    "Saved by the Bell": "bell",
    "Kenan & Kel": "soda",
    "The PJs": "city",
    "Veronica Mars": "magnifier",
    "Six Feet Under": "candle",
    "Monk": "checklist",
    "Boston Legal": "columns",
    "Family Guy": "couch",
    "Diff'rent Strokes": "hat",
    "Father Knows Best": "little-tree",
    "Dragnet (1951)": "badge",
    "Rudolph the Red-Nosed Reindeer": "antlers",
    "A Charlie Brown Christmas": "little-tree",
    "How the Grinch Stole Christmas!": "sack",
    "The Little Drummer Boy": "drum",
    "Frosty the Snowman": "snowman",
    "Santa Claus Is Comin' to Town": "stocking",
    "The Year Without a Santa Claus": "weather",
    "The Snowman": "scarf",
    "A Muppet Family Christmas": "puppet",
    "A Garfield Christmas": "lasagna",
    "A Claymation Christmas Celebration": "clay",
    "Olive, the Other Reindeer": "paw",
    "Prep & Landing": "sleigh"
  };
  function showMarkHTML(sh) {
    var mark = SHOW_MARK[sh.name];
    var content;
    if (mark) {
      content = '<svg focusable="false" viewBox="0 0 32 32"><use href="show-marks.svg#' + mark + '"></use></svg>';
    } else {
      var words = norm(sh.name).split(" ").filter(function (word) {
        return !/^(a|an|the|of|and|in|by|from|with|to)$/.test(word);
      });
      var initials = words.length > 1
        ? words.slice(0, 3).map(function (word) { return word[0]; }).join("")
        : (words[0] || sh.name).slice(0, 3);
      content = esc(initials.toUpperCase());
    }
    return '<span class="show-mark" aria-hidden="true" data-genre="' + sh.featured.genre + '">' + content + '</span>';
  }

  /* ---------- Where to stream (streaming.js) ---------- */
  var STREAM = window.HOLIDAY_STREAMING || { shows: {}, titles: {} };
  var streamDate = STREAM.checked ? new Date(STREAM.checked + "T12:00:00") : null;
  var streamAsOf = streamDate ? MONTHS[streamDate.getMonth()] + " " + streamDate.getDate() + ", " + streamDate.getFullYear() : "";
  function titleStream(e) { return STREAM.titles && STREAM.titles[e.id]; }
  function servicesOf(e) {
    var s = titleStream(e) || STREAM.shows[e.show];
    return s ? s.services : [];
  }
  function streamHTML(e, long) {
    var title = titleStream(e);
    var s = title || STREAM.shows[e.show];
    if (!s) return "";
    var link = '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">JustWatch (US)</a>';
    return '<p class="where">' + (title ? "Watch this special:" : "Show streams on:") + " " + s.services.map(function (v) { return '<span class="svc">' + esc(v) + "</span>"; }).join("") +
      '<span class="where-date">as of ' + streamAsOf + "</span>" +
      (title ? link : long ? "<small>Show-level listing from " + link + "; a service may not carry every season or this holiday episode, and catalogs change often.</small>" : "") +
      "</p>";
  }
  function entryLabel(e) { return e.show === e.title ? e.title : e.show + ": " + e.title; }

  /* ---------- Tape (watchlist) ---------- */
  var tape = load();
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      var ids = {};
      EPISODES.forEach(function (e) { ids[e.id] = true; });
      return Array.isArray(v) ? v.filter(function (id) { return ids[id]; }) : [];
    } catch (err) { return []; }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(tape)); } catch (err) { /* storage blocked: list lives for this visit */ }
  }
  function isTaped(id) { return tape.indexOf(id) !== -1; }
  function toggleTape(id, btn) {
    var ep = byId(id);
    if (isTaped(id)) { tape = tape.filter(function (t) { return t !== id; }); toast("Erased “" + ep.title + "” from your tape"); }
    else {
      tape.push(id);
      toast("● REC  “" + ep.title + "” is on " + (tapeName() ? "“" + tapeName() + "”" : "your tape"));
      if (!reduceMotion) recFeedback(btn);
    }
    save();
    syncTapeUI(id);
  }
  // A short "recording" moment: the button's red light blinks and the masthead cassette reels turn.
  function recFeedback(btn) {
    var tb = $("open-tape");
    tb.classList.remove("rolling"); void tb.offsetWidth; tb.classList.add("rolling");
    clearTimeout(tb._t); tb._t = setTimeout(function () { tb.classList.remove("rolling"); }, 1100);
    if (!btn) return;
    btn.classList.remove("recording"); void btn.offsetWidth; btn.classList.add("recording");
    setTimeout(function () { btn.classList.remove("recording"); }, 900);
  }

  var NAME_KEY = "holiday-special:tape-name:v1";
  function tapeName() { try { return (localStorage.getItem(NAME_KEY) || "").trim(); } catch (err) { return ""; } }
  function setTapeName(v) { try { localStorage.setItem(NAME_KEY, v); } catch (err) { /* ignore */ } }
  function byId(id) { for (var i = 0; i < EPISODES.length; i++) if (EPISODES[i].id === id) return EPISODES[i]; }

  function syncTapeUI(changedId) {
    var c = $("tape-count");
    c.textContent = tape.length;
    $("open-tape").setAttribute("aria-label", "My tape, " + tape.length + (tape.length === 1 ? " title" : " titles") + " saved");
    if (!reduceMotion && changedId) { c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
    document.querySelectorAll(".rec").forEach(function (b) {
      var on = isTaped(b.dataset.id);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.querySelector(".rec-label").textContent = on ? "On my tape" : "Tape it";
      b.closest(".row").classList.toggle("is-taped", on);
    });
    renderTape();
    if ($("taped-only").checked && changedId) render();
  }

  function renderTape() {
    var list = $("tape-list");
    list.innerHTML = "";
    var eps = tape.map(byId).filter(Boolean);
    $("tape-empty").hidden = eps.length > 0;
    list.hidden = eps.length === 0;
    $("tape-clear").hidden = eps.length === 0;
    $("tape-tools").hidden = eps.length === 0;
    $("tape-sub").textContent = eps.length
      ? eps.length + (eps.length === 1 ? " title" : " titles") + " · saved on this device only"
      : "Saved on this device only.";
    eps.forEach(function (e, i) {
      var li = document.createElement("li");
      li.innerHTML =
        '<span class="t-no" aria-hidden="true">' + String(i + 1).padStart(2, "0") + '</span><span class="t-title"></span><span class="t-meta"></span>' +
        '<button type="button" class="btn btn-quiet">Erase</button>';
      li.querySelector(".t-title").textContent = e.title;
      li.querySelector(".t-meta").textContent = (e.show === e.title ? "" : e.show + " · ") + seLabel(e) + " · " + e._year;
      var b = li.querySelector("button");
      b.setAttribute("aria-label", "Erase " + e.title + " from my tape");
      b.addEventListener("click", function () {
        var next = li.nextElementSibling || li.previousElementSibling;
        toggleTape(e.id);
        var focusTarget = next && list.contains(next) ? next.querySelector("button") : $("tape-close");
        (focusTarget || $("tape-close")).focus();
      });
      list.appendChild(li);
    });
  }

  /* ---------- Filters ---------- */
  function fillSelect(sel, values, labeler) {
    values.forEach(function (v) {
      var o = document.createElement("option");
      o.value = v; o.textContent = labeler ? labeler(v) : v;
      sel.appendChild(o);
    });
  }
  var nets = {};
  var hols = {};
  EPISODES.forEach(function (e) { nets[e.network] = (nets[e.network] || 0) + 1; (e.holidays || []).forEach(function (h) { hols[h] = (hols[h] || 0) + 1; }); });
  fillSelect($("network"), Object.keys(nets).sort(), function (n) { return n + " (" + nets[n] + ")"; });
  fillSelect($("holiday"), Object.keys(hols).sort(function (a, b) { return hols[b] - hols[a]; }), function (h) { return HOLIDAY_LABEL[h] + " (" + hols[h] + ")"; });
  var svcs = {};
  EPISODES.forEach(function (e) {
    servicesOf(e).forEach(function (v) {
      if (!svcs[v]) svcs[v] = new Set();
      svcs[v].add(titleStream(e) ? e.id : e.show);
    });
  });
  fillSelect($("svc"), Object.keys(svcs).sort(function (a, b) { return svcs[b].size - svcs[a].size || a.localeCompare(b); }), function (v) { return v + " (" + svcs[v].size + ")"; });
  $("svc").title = streamAsOf ? "Per JustWatch (US), as of " + streamAsOf : "";
  var DECADE_LABEL = { classic: "the classics", "1990": "the ’90s", "2000": "the ’00s" };

  function state() {
    var fd = new FormData(form);
    return {
      q: q.value.trim(),
      genre: fd.get("genre") || "all",
      decade: fd.get("decade") || "all",
      specials: $("specials-only").checked,
      network: fd.get("network") || "all",
      holiday: fd.get("holiday") || "all",
      svc: fd.get("svc") || "all",
      sort: fd.get("sort") || "date",
      taped: $("taped-only").checked,
      yt: $("yt-only").checked
    };
  }
  var ytCount = EPISODES.filter(function (e) { return e.youtube; }).length;
  $("yt-only-label").textContent = "Has a Watch on YouTube link (" + ytCount + ")";

  function matches(e, s, terms) {
    if (s.genre !== "all" && e.genre !== s.genre) return false;
    if (s.specials && !e.standalone) return false;
    if (s.decade === "classic" ? e._year >= 1990 : s.decade !== "all" && Math.floor(e._year / 10) * 10 !== +s.decade) return false;
    if (s.svc !== "all" && servicesOf(e).indexOf(s.svc) === -1) return false;
    if (s.network !== "all" && e.network !== s.network) return false;
    if (s.holiday !== "all" && (e.holidays || []).indexOf(s.holiday) === -1) return false;
    if (s.taped && !isTaped(e.id)) return false;
    if (s.yt && !e.youtube) return false;
    if (!terms.length) return true;
    if (terms.length > 1 && e._hayCompact.indexOf(terms.join("")) !== -1) return true;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      // one- and two-letter terms ("x", "oc") only count at the start of a word
      if (t.length < 3) { if ((" " + e._hay).indexOf(" " + t) === -1) return false; }
      else if (e._hay.indexOf(t) === -1 && e._hayCompact.indexOf(t) === -1) return false;
    }
    return true;
  }

  function seLabel(e) {
    if (e.standalone) return "TV special";
    if (e.special) return e.special;
    return "S" + e.season + " · E" + e.episode;
  }

  function rowHTML(e, o) {
    o = o || {};
    var d = e._date, sh = showOf(e), multi = !o.specials && sh.eps.length > 1;
    var badge = !multi ? "" : e === sh.featured
      ? '<span class="pick-badge">Our pick</span>'
      : o.match ? '<span class="pick-badge match">Matches your search</span>' : "";
    var showName = o.card && multi
      ? '<button type="button" class="show-link" data-show="' + sh.slug + '"' + (o.hl ? ' data-hl="' + esc(o.hl) + '"' : "") + ">" + esc(e.show) + '<span class="visually-hidden">: see all ' + sh.eps.length + " holiday episodes</span></button>"
      : esc(e.show);
    var more = "";
    if (o.card && multi) {
      var n = sh.eps.length - 1;
      more = '<button type="button" class="more-eps" data-show="' + sh.slug + '"' + (o.hl ? ' data-hl="' + esc(o.hl) + '"' : "") + ">" +
        '<span class="more-n">+' + n + "</span> more holiday " + (n === 1 ? "episode" : "episodes") +
        (o.otherMatches ? ' <span class="more-match">' + o.otherMatches + (o.otherMatches === 1 ? " also matches" : " also match") + "</span>" : "") +
        '<span class="visually-hidden"> from ' + esc(e.show) + "</span></button>";
    }
    var hol = (e.holidays || []).map(function (h) { return '<span class="tag">' + HOLIDAY_LABEL[h] + "</span>"; }).join("");
    var gem = e.gem
      ? '<p class="gem-note"><span class="gem-k">Hidden gem · our call</span> ' + esc(e.gem.reason) + ' <a href="' + esc(e.gem.url) + '" target="_blank" rel="noopener noreferrer">' + esc(e.gem.publisher) + '<span class="visually-hidden"> ranking (opens in a new tab)</span></a></p>'
      : "";
    return (
      '<li class="row' + (o.match && !o.card ? " hl" : "") + '" data-id="' + e.id + '">' +
        '<div class="slot">' +
          '<span class="slot-date">' + MONTHS[d.getMonth()] + " " + d.getDate() + "<small>" + DAYS[d.getDay()] + " " + e._year + "</small></span>" +
          '<span class="bug" data-net="' + esc(e.network) + '" title="' + esc(e.network) + '">' + esc(e.bug || e.network) + "</span>" +
          (o.card ? showMarkHTML(sh) : "") +
        "</div>" +
        '<div class="row-main">' +
          badge +
          (e.show === e.title ? "" : '<p class="show">' + showName + "</p>") +
          '<h4 class="ep-title">' + esc(e.title) + "</h4>" +
          '<p class="meta"><span>' + seLabel(e) + "</span>" + (e.minutes ? "<span>" + e.minutes + " min</span>" : "") + "<span>" + GENRE_LABEL[e.genre] + "</span>" + hol + "</p>" +
          '<p class="blurb">' + esc(e.blurb) + "</p>" +
          gem +
          (o.card ? streamHTML(e) : "") +
          more +
        "</div>" +
        '<div class="row-actions">' +
          '<button type="button" class="rec" data-id="' + e.id + '" aria-pressed="false"><span class="rec-label">Tape it</span><span class="visually-hidden">: ' + esc(entryLabel(e)) + "</span></button>" +
          ytHTML(e) +
          '<a class="ref" href="' + esc(e.source) + '" target="_blank" rel="noopener noreferrer">' + (e.standalone || e.sourceLabel ? esc(e.sourceLabel || "About this special") : "Episode list") + '<span class="visually-hidden"> for ' + esc(entryLabel(e)) + " (opens in a new tab)</span></a>" +
        "</div>" +
      "</li>"
    );
  }
  var YT_KIND = { full: "Full episode", condensed: "Condensed", clip: "Clip" };
  function ytHTML(e) {
    var y = e.youtube;
    if (!y || !YT_KIND[y.kind]) return "";
    return '<a class="yt" href="' + esc(y.url) + '" target="_blank" rel="noopener noreferrer">Watch on YouTube <span class="yt-kind">' + YT_KIND[y.kind] + "</span>" +
      '<span class="visually-hidden">: ' + esc(entryLabel(e)) + " (official " + esc(y.channel) + " channel, opens YouTube)</span></a>";
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function render() {
    var s = state();
    var terms = norm(s.q).split(" ").filter(Boolean);
    var list = EPISODES.filter(function (e) { return matches(e, s, terms); });

    lastList = list;

    // The full guide groups by show; browsing specials lists each broadcast separately.
    var byShow = {}, cards = [];
    list.forEach(function (e) {
      var k = s.specials ? e.id : e.show;
      var c = byShow[k];
      if (!c) { c = byShow[k] = { sh: showOf(e), hits: [] }; cards.push(c); }
      c.hits.push(e);
    });
    cards.forEach(function (c) {
      c.hits.sort(function (a, b) { return a._date - b._date; });
      c.lead = c.hits.indexOf(c.sh.featured) !== -1 ? c.sh.featured : c.hits[0];
    });
    var byName = s.sort === "show";
    var nameOf = function (c) { return s.specials ? c.lead.title : c.sh.name; };
    var key = byName
      ? function (c) { var ch = norm(nameOf(c).replace(/^the\s+/i, "")).charAt(0).toUpperCase(); return /[A-Z]/.test(ch) ? ch : "#"; }
      : function (c) { return String(c.lead._year); };
    cards.sort(byName
      ? function (a, b) { return key(a).localeCompare(key(b)) || nameOf(a).localeCompare(nameOf(b)); }
      : function (a, b) { return a.lead._date - b.lead._date || nameOf(a).localeCompare(nameOf(b)); });
    var groups = [], idx = {};
    cards.forEach(function (c) {
      var k = key(c);
      if (!(k in idx)) { idx[k] = groups.length; groups.push({ k: k, items: [] }); }
      groups[idx[k]].items.push(c);
    });
    var filtered = s.q || s.specials || s.genre !== "all" || s.decade !== "all" || s.network !== "all" || s.holiday !== "all" || s.svc !== "all" || s.taped || s.yt;

    results.innerHTML = groups.map(function (g) {
      var n = g.items.length;
      var gid = "g-" + norm(g.k).replace(/ /g, "-");
      return '<section class="year" aria-labelledby="' + gid + '">' +
        '<div class="year-head"><h3 id="' + gid + '">' + esc(g.k) + '</h3><span class="wrap" aria-hidden="true"></span><span class="year-count">' + n + (s.specials ? (n === 1 ? " special" : " specials") : (n === 1 ? " title" : " titles")) + "</span></div>" +
        '<ol class="rows">' + g.items.map(function (c) {
          var hl = filtered ? c.hits.map(function (e) { return e.id; }).join(",") : "";
          return rowHTML(c.lead, { card: true, specials: s.specials, match: filtered && c.lead !== c.sh.featured, hl: hl, otherMatches: filtered ? c.hits.length - 1 : 0 });
        }).join("") + "</ol></section>";
    }).join("");

    empty.hidden = list.length > 0;
    if (!list.length) {
      var bits = [];
      if (s.q) bits.push("“" + s.q + "”");
      if (s.specials) bits.push("TV specials");
      if (s.genre !== "all") bits.push(GENRE_LABEL[s.genre]);
      if (s.decade !== "all") bits.push(DECADE_LABEL[s.decade] || s.decade);
      if (s.network !== "all") bits.push(s.network);
      if (s.holiday !== "all") bits.push(HOLIDAY_LABEL[s.holiday]);
      if (s.svc !== "all") bits.push(s.svc);
      $("empty-msg").textContent = s.taped && !tape.length
        ? "Your tape is blank, so there’s nothing to show yet. Tape a few titles first."
        : "Nothing in the guide matches " + (bits.length ? bits.join(" + ") : "those filters") + (s.taped ? " on your tape" : "") + (s.yt ? " with a YouTube link" : "") + ". Try fewer words, or clear the filters.";
      renderTry(s);
    }
    var nShows = Object.keys(SHOWS).length;
    $("listings-title").textContent = s.specials ? "Christmas TV specials" : "This week's listings, every winter on file";
    summary.innerHTML = s.specials
      ? "<strong>" + list.length + "</strong> " + (list.length === 1 ? "special" : "specials") + " found."
      : filtered
        ? "<strong>" + cards.length + "</strong> of " + nShows + " titles, with " + list.length + " matching " + (list.length === 1 ? "listing." : "listings.")
        : "<strong>" + EPISODES.length + "</strong> holiday listings across " + nShows + " series and standalone specials.";
    $("surprise").disabled = list.length < 2;
    egg(terms);

    var extra = ["network", "holiday", "svc", "sort"].filter(function (k) { return s[k] !== "all" && s[k] !== "date"; }).length + (s.taped ? 1 : 0) + (s.yt ? 1 : 0);
    $("filters-toggle").textContent = extra ? "More filters (" + extra + ")" : "More filters";

    syncTapeUI();
    writeURL(s);
    observe();
  }

  /* ---------- URL state (shareable filters, no tape) ---------- */
  function writeURL(s) {
    var p = new URLSearchParams();
    if (s.q) p.set("q", s.q);
    ["genre", "decade", "network", "holiday", "svc"].forEach(function (k) { if (s[k] !== "all") p.set(k, s[k]); });
    if (s.specials) p.set("format", "special");
    if (s.sort !== "date") p.set("sort", s.sort);
    if (s.yt) p.set("yt", "1");
    if (openShow) { p.set("show", openShow.sh.slug); if (openShow.hl.length) p.set("ep", openShow.hl[0]); }
    var str = p.toString();
    try { history.replaceState(null, "", location.pathname + (str ? "?" + str : "") + location.hash); } catch (err) { /* file:// in some browsers */ }
  }
  function readURL() {
    var p = new URLSearchParams(location.search);
    $("specials-only").checked = p.get("format") === "special";
    if (p.get("q")) { q.value = p.get("q"); $("q-cover").value = p.get("q"); }
    ["genre", "decade"].forEach(function (k) {
      var v = p.get(k);
      var el = v && form.querySelector('input[name="' + k + '"][value="' + CSS.escape(v) + '"]');
      if (el) el.checked = true;
    });
    ["network", "holiday", "svc", "sort"].forEach(function (k) {
      var v = p.get(k), sel = $(k);
      if (v && Array.prototype.some.call(sel.options, function (o) { return o.value === v; })) { sel.value = v; form.classList.add("open"); $("filters-toggle").setAttribute("aria-expanded", "true"); }
    });
    if (p.get("yt") === "1") { $("yt-only").checked = true; form.classList.add("open"); $("filters-toggle").setAttribute("aria-expanded", "true"); }
    readSharedTape(p);
  }

  function resetAll() {
    HTMLFormElement.prototype.reset.call(form); // the #reset button shadows form.reset
    q.value = ""; $("q-cover").value = "";
    render();
  }

  /* ---------- Entrances ---------- */
  var io = "IntersectionObserver" in window && !reduceMotion ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;
  function observe() {
    if (!io) return;
    var rows = results.querySelectorAll(".year-head, .row");
    var vh = window.innerHeight;
    var stagger = 0;
    rows.forEach(function (r) {
      var top = r.getBoundingClientRect().top;
      if (top < vh * 0.95) return; // already on screen: never hide what the reader can see
      r.classList.add("reveal");
      r.style.transitionDelay = (stagger++ % 4) * 70 + "ms";
      io.observe(r);
    });
  }

  /* ---------- Toast ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* ---------- Cover stats ---------- */
  (function () {
    var rows = [[EPISODES.length, "listings"], [Object.keys(SHOWS).length, "titles"], [EPISODES.filter(function (e) { return e.standalone; }).length, "TV specials"]];
    $("cover-stats").innerHTML = rows.map(function (r) { return "<div><dt>" + r[1] + "</dt><dd>" + r[0] + "</dd></div>"; }).join("");
  })();

  /* ---------- Easter eggs (only for the right search words) ---------- */
  var EGGS = {
    festivus: "The aluminium pole is up. Airing of grievances to follow.",
    chrismukkah: "Eight nights plus one big morning: the best of both.",
    kwanzaa: "Seven principles, seven candles. Habari gani?"
  };
  function egg(terms) {
    var el = $("egg"), word = terms.join("");
    var hit = Object.keys(EGGS).filter(function (k) { return word.indexOf(k) !== -1; })[0];
    if (!hit) { el.hidden = true; el.dataset.k = ""; return; }
    if (el.dataset.k === hit) return;
    el.dataset.k = hit;
    el.textContent = EGGS[hit];
    el.className = "egg egg-" + hit;
    el.hidden = false;
  }

  /* ---------- Empty-state suggestions ---------- */
  var TRY = ["Festivus", "Chrismukkah", "Pokémon", "Hanukkah", "Batman", "Doctor Who", "Rugrats"];
  var TRY_SPECIALS = ["Charlie Brown", "Grinch", "Rudolph", "Muppets", "Frosty"];
  function renderTry(s) {
    var cur = norm(q.value);
    var picks = (s.specials ? TRY_SPECIALS : TRY).filter(function (t) { return norm(t) !== cur; }).slice(0, 4);
    $("try-chips").innerHTML = picks.map(function (t) { return '<button type="button" class="try-chip" data-q="' + esc(t) + '">' + esc(t) + "</button>"; }).join("");
  }

  /* ---------- Tune to an episode (Change the channel, Tonight's lineup) ---------- */
  function rowEl(id) { return results.querySelector('.row[data-id="' + CSS.escape(id) + '"]'); }
  var tuneToken = 0;
  function tuneTo(id, quiet) {
    var r = rowEl(id);
    // Episodes that aren't leading a card are found inside their show's view.
    if (!r) {
      var ep = byId(id);
      if (!ep) return;
      showSheet(showOf(ep), [id], { push: true });
      if (!quiet) toast("Now showing: " + entryLabel(ep));
      return;
    }
    results.querySelectorAll(".row.tuned").forEach(function (x) { x.classList.remove("tuned"); });
    r.classList.remove("reveal"); r.classList.add("in");
    // Nearby rows glide into place; far ones cut straight there, like changing the channel.
    var far = Math.abs(r.getBoundingClientRect().top - innerHeight / 2) > innerHeight * 1.5;
    var glide = !reduceMotion && !far;
    r.scrollIntoView({ behavior: glide ? "smooth" : "instant", block: "center" });
    r.setAttribute("tabindex", "-1");
    r.focus({ preventScroll: true });
    // Show the static once the row has arrived on screen, not mid-scroll.
    var token = ++tuneToken, done = false;
    function land() {
      if (done || token !== tuneToken) return;
      done = true;
      window.removeEventListener("scrollend", land);
      r.classList.add("tuned");
      clearTimeout(r._t); r._t = setTimeout(function () { r.classList.remove("tuned"); }, 2600);
    }
    if (!glide) land();
    else { window.addEventListener("scrollend", land); setTimeout(land, 700); }
    var e = byId(id);
    if (!quiet) toast("Now showing: " + entryLabel(e));
  }
  var lastPick = null, dialTurn = 0, lastList = [];
  // Any matching episode can come up, not only the ones leading a card.
  function surprise() {
    var pool = lastList.length > 1 ? lastList.filter(function (e) { return e.id !== lastPick; }) : lastList;
    if (!pool.length) return;
    lastPick = pool[Math.floor(Math.random() * pool.length)].id;
    dialTurn += 60 + Math.floor(Math.random() * 4) * 30;
    document.querySelector("#surprise .dial").style.transform = "rotate(" + dialTurn + "deg)";
    tuneTo(lastPick);
  }

  /* ---------- Show view: a bottom sheet on phones, a side drawer on wide screens ---------- */
  var sheet = $("show-dialog"), openShow = null, sheetPushed = false, sheetReturn = null;
  var CONF_NOTE = {
    strong: "Two or more published rankings agree.",
    moderate: "Based on one published ranking, or a split where most sources lean this way.",
    thin: "Evidence is thin: we found no published ranking that compares these episodes, so this is our own call."
  };
  function sheetHTML(sh, hl) {
    var f = sh.featured, info = sh.info, multi = sh.eps.length > 1;
    var why = "";
    if (multi && info) {
      why = '<div class="why">' +
        '<p class="why-text"><span class="why-k">Why this one</span> ' + esc(info.rationale) + "</p>" +
        '<details class="why-src"><summary>How we picked' + (info.confidence === "thin" ? ' <span class="thin">thin evidence</span>' : "") + "</summary>" +
          "<p>" + CONF_NOTE[info.confidence] + " “Our pick” is an editorial choice, not an official ranking.</p>" +
          (info.sources && info.sources.length ? '<ul>' + info.sources.map(function (src) {
            return '<li><a href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer">' + esc(src.title) + "</a> <span>" + esc(src.publisher) + "</span>" + (src.note ? "<small>" + esc(src.note) + "</small>" : "") + "</li>";
          }).join("") + "</ul>" : "") + "</details></div>";
    } else if (multi) {
      why = '<p class="why-text why-none">No pick researched for this show yet, so it leads with its earliest episode.</p>';
    }
    return '<header class="sheet-head">' + showMarkHTML(sh) +
        '<h2 id="show-title" tabindex="-1">' + esc(sh.name) + "</h2>" +
        '<p class="sheet-sub"><span class="bug" data-net="' + esc(f.network) + '">' + esc(f.bug || f.network) + "</span>" +
        '<span>' + (!multi && f.standalone ? "TV special" : sh.eps.length + " holiday " + (multi ? "episodes" : "episode")) + " · " + GENRE_LABEL[f.genre] + " · " + sh.eps[0]._year +
        (multi && sh.eps[0]._year !== sh.eps[sh.eps.length - 1]._year ? "–" + sh.eps[sh.eps.length - 1]._year : "") + "</span></p>" +
        '<button type="button" class="sheet-close" id="show-close" aria-label="Close ' + esc(sh.name) + '">✕</button>' +
      "</header>" +
      '<div class="sheet-body">' + why + streamHTML(f, true) +
        '<ol class="rows">' + sh.order.map(function (e, i) {
          var row = rowHTML(e, { match: hl.indexOf(e.id) !== -1 && e !== f });
          return i === 1 ? '</ol><h3 class="sheet-more">More from ' + esc(sh.name) + ', as they aired</h3><ol class="rows">' + row : row;
        }).join("") + "</ol></div>";
  }
  function showSheet(sh, hl, opt) {
    opt = opt || {};
    hl = (hl || []).filter(function (id) { return sh.eps.some(function (e) { return e.id === id; }); });
    if (!sheet.open) sheetReturn = document.activeElement;
    openShow = { sh: sh, hl: hl };
    sheet.innerHTML = '<div class="sheet-shell">' + sheetHTML(sh, hl) + "</div>";
    syncTapeUI();
    if (!sheet.open) { if (sheet.showModal) sheet.showModal(); else sheet.setAttribute("open", ""); }
    if (opt.push) {
      try { history.pushState({ show: sh.slug }, "", location.pathname + urlWith(sh.slug, hl[0]) + location.hash); sheetPushed = true; } catch (err) { /* ignore */ }
    } else writeURL(state());
    var target = hl.length && sheet.querySelector('.row[data-id="' + CSS.escape(hl[0]) + '"]');
    if (target) {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "center", behavior: "instant" });
    } else {
      sheet.querySelector(".sheet-body").scrollTop = 0;
      $("show-title").focus({ preventScroll: true });
    }
  }
  function urlWith(slug, ep) {
    var p = new URLSearchParams(location.search);
    p.delete("show"); p.delete("ep");
    if (slug) { p.set("show", slug); if (ep) p.set("ep", ep); }
    var str = p.toString();
    return str ? "?" + str : "";
  }
  // Closing steps back through history if opening added an entry, so Back and ✕ agree.
  function closeSheet() {
    if (!openShow) return;
    if (sheetPushed) { sheetPushed = false; history.back(); return; }
    finishClose();
  }
  function finishClose() {
    openShow = null;
    if (sheet.open) sheet.close();
    try { history.replaceState(null, "", location.pathname + urlWith(null) + location.hash); } catch (err) { /* ignore */ }
    if (sheetReturn && document.contains(sheetReturn)) sheetReturn.focus({ preventScroll: true });
    sheetReturn = null;
  }
  function fromURL(search) {
    var p = new URLSearchParams(search == null ? location.search : search), sh = SHOW_BY_SLUG[p.get("show") || ""];
    if (sh) showSheet(sh, p.get("ep") ? [p.get("ep")] : []);
    else if (openShow) { sheetPushed = false; finishClose(); }
  }
  window.addEventListener("popstate", function () { sheetPushed = false; fromURL(); });
  sheet.addEventListener("click", function (ev) {
    if (ev.target === sheet || ev.target.closest("#show-close")) { closeSheet(); return; }
    var b = ev.target.closest(".rec");
    if (b) toggleTape(b.dataset.id, b);
  });
  sheet.addEventListener("cancel", function (ev) { ev.preventDefault(); closeSheet(); });
  results.addEventListener("click", function (ev) {
    var b = ev.target.closest(".more-eps, .show-link");
    if (!b) return;
    showSheet(SHOW_BY_SLUG[b.dataset.show], b.dataset.hl ? b.dataset.hl.split(",") : [], { push: true });
  });

  /* ---------- Tonight's lineup + countdown ---------- */
  function doy(m, d) { return Math.round((Date.UTC(2001, m, d) - Date.UTC(2001, 0, 1)) / 864e5); }
  (function tonight() {
    var now = new Date();
    var t = doy(now.getMonth(), now.getDate());
    var scored = EPISODES.map(function (e) {
      var a = Math.abs(doy(e._date.getMonth(), e._date.getDate()) - t);
      return { e: e, d: Math.min(a, 365 - a) };
    }).sort(function (a, b) { return a.d - b.d || a.e._year - b.e._year; });
    if (!scored.length || scored[0].d > 45) return; // out of season: keep the page quiet
    var seen = {}, picks = [];
    scored.forEach(function (x) { if (picks.length < 4 && !seen[x.e.show]) { seen[x.e.show] = 1; picks.push(x); } });
    var label = MONTHS[now.getMonth()] + " " + now.getDate();
    $("tonight-date").textContent = DAYS[now.getDay()] + " · " + label;
    $("tonight-note").textContent = picks[0].d === 0
      ? "Episodes and specials that first aired on " + label + " or close to it."
      : "Episodes and specials whose first air date sits closest to " + label + ".";
    $("tonight-list").innerHTML = picks.map(function (x, i) {
      var e = x.e, d = e._date;
      var when = x.d === 0 ? "On this date" : x.d === 1 ? "1 day off" : x.d + " days off";
      return '<li style="--i:' + i + '">' +
        '<span class="bug" data-net="' + esc(e.network) + '">' + esc(e.bug || e.network) + "</span>" +
        '<button type="button" class="tune" data-id="' + e.id + '">' +
          (e.show === e.title ? "" : '<span class="tune-show">' + esc(e.show) + "</span>") +
          '<span class="tune-title">' + esc(e.title) + "</span>" +
          '<span class="tune-meta">' + MONTHS[d.getMonth()] + " " + d.getDate() + ", " + e._year + " · " + when + "</span>" +
          '<span class="visually-hidden">, show it in the listings</span>' +
        "</button></li>";
    }).join("");
    var xmas = new Date(now.getFullYear(), 11, 25);
    var days = Math.round((xmas - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    var c = $("countdown");
    if (days === 0) { c.textContent = "It’s Christmas. Everything’s on."; c.hidden = false; }
    else if (days > 0 && days <= 40) { c.innerHTML = "<strong>" + days + "</strong> " + (days === 1 ? "sleep" : "sleeps") + " till Christmas"; c.hidden = false; }
    $("tonight").hidden = false;
  })();

  /* ---------- Share, print and receive a tape ---------- */
  function tapeEps() { return tape.map(byId).filter(Boolean); }
  function shareTape() {
    var eps = tapeEps();
    if (!eps.length) return;
    var name = tapeName() || "My holiday tape";
    var url = location.origin + location.pathname + "?tape=" + encodeURIComponent(eps.map(function (e) { return e.id; }).join(",")) + (tapeName() ? "&label=" + encodeURIComponent(tapeName()) : "");
    var text = name + "\n" + eps.map(function (e, i) { return (i + 1) + ". " + entryLabel(e) + " (" + e._year + ")"; }).join("\n");
    var copy = function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text + "\n\nLoad it in Holiday Special: " + url)
          .then(function () { toast("Copied the list and a link that loads it"); })
          .catch(function () { window.prompt("Copy this link to share your tape", url); });
      } else window.prompt("Copy this link to share your tape", url);
    };
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      navigator.share({ title: name, text: text, url: url }).catch(function (err) { if (err && err.name !== "AbortError") copy(); });
    } else copy();
  }
  function printTape() {
    var eps = tapeEps();
    var sheet = $("print-sheet");
    sheet.innerHTML = '<p class="ps-kicker">Holiday Special · fridge listing</p><h1></h1><ol></ol><p class="ps-foot">Air dates are original premieres. Find them again at Holiday Special.</p>';
    sheet.querySelector("h1").textContent = tapeName() || "My holiday tape";
    var ol = sheet.querySelector("ol");
    eps.forEach(function (e) {
      var li = document.createElement("li");
      var d = e._date;
      li.innerHTML = '<span class="ps-box" aria-hidden="true"></span><span class="ps-date"></span><span class="ps-what"><b></b> <i></i></span><span class="ps-net"></span>';
      li.querySelector(".ps-date").textContent = MONTHS[d.getMonth()] + " " + d.getDate() + ", " + e._year;
      li.querySelector("b").textContent = e.show;
      li.querySelector("i").textContent = (e.show === e.title ? "" : e.title + " · ") + seLabel(e);
      li.querySelector(".ps-net").textContent = e.network;
      ol.appendChild(li);
    });
    document.body.classList.add("print-tape");
    window.print();
    setTimeout(function () { document.body.classList.remove("print-tape"); }, 500);
  }
  var shared = [];
  function readSharedTape(p) {
    var raw = p.get("tape");
    if (!raw) return;
    var seen = {};
    shared = raw.split(",").filter(function (id) { if (seen[id] || !byId(id)) return false; seen[id] = 1; return true; });
    if (!shared.length) return;
    var label = (p.get("label") || "").slice(0, 40);
    $("shared-msg").textContent = (label ? "It’s labelled “" + label + "” and" : "It") + " holds " + shared.length + (shared.length === 1 ? " title." : " titles.") + " Adding them won’t erase anything already on yours.";
    $("shared-list").innerHTML = shared.map(function (id) { var e = byId(id); return "<li>" + esc(entryLabel(e)) + "</li>"; }).join("");
    $("shared").hidden = false;
  }
  $("shared-add").addEventListener("click", function () {
    var added = 0;
    shared.forEach(function (id) { if (!isTaped(id)) { tape.push(id); added++; } });
    save(); syncTapeUI("shared");
    $("shared").hidden = true;
    toast(added ? "Added " + added + (added === 1 ? " title" : " titles") + " to your tape" : "You already had all of these");
    $("open-tape").focus();
  });
  $("shared-dismiss").addEventListener("click", function () { $("shared").hidden = true; q.focus(); });

  /* ---------- Events ---------- */
  var debounce;
  q.addEventListener("input", function () { clearTimeout(debounce); debounce = setTimeout(render, 120); });
  form.addEventListener("change", function (ev) { if (ev.target !== q) render(); });
  $("reset").addEventListener("click", resetAll);
  $("empty-reset").addEventListener("click", function () { resetAll(); q.focus(); });
  $("filters-toggle").addEventListener("click", function () {
    var open = form.classList.toggle("open");
    this.setAttribute("aria-expanded", open ? "true" : "false");
  });
  $("cover-search").addEventListener("submit", function (ev) {
    ev.preventDefault();
    q.value = $("q-cover").value;
    render();
    $("listings").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    q.focus({ preventScroll: true });
  });
  results.addEventListener("click", function (ev) {
    var b = ev.target.closest(".rec");
    if (b) toggleTape(b.dataset.id, b);
  });
  $("surprise").addEventListener("click", surprise);
  $("tonight-list").addEventListener("click", function (ev) {
    var b = ev.target.closest(".tune");
    if (b) tuneTo(b.dataset.id);
  });
  $("try-chips").addEventListener("click", function (ev) {
    var b = ev.target.closest(".try-chip");
    if (!b) return;
    var specials = $("specials-only").checked;
    HTMLFormElement.prototype.reset.call(form);
    $("specials-only").checked = specials;
    q.value = b.dataset.q; $("q-cover").value = "";
    render();
    q.focus();
  });
  var nameInput = $("tape-name");
  nameInput.value = tapeName();
  nameInput.addEventListener("input", function () { setTapeName(nameInput.value.trim()); });
  $("tape-share").addEventListener("click", shareTape);
  $("tape-print").addEventListener("click", printTape);

  var lastFocus;
  $("open-tape").addEventListener("click", function () {
    lastFocus = document.activeElement;
    renderTape();
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
    $("tape-close").focus();
  });
  $("tape-close").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (ev) { if (ev.target === dialog) dialog.close(); });
  dialog.addEventListener("close", function () { if (lastFocus) lastFocus.focus(); });
  $("tape-clear").addEventListener("click", function () {
    if (!window.confirm("Erase everything from your tape?")) return;
    tape = [];
    save();
    syncTapeUI("all");
    toast("Tape erased");
    $("tape-close").focus();
  });
  window.addEventListener("storage", function (ev) { if (ev.key === STORE_KEY) { tape = load(); syncTapeUI(); } });

  var firstSearch = location.search;
  readURL();
  render();
  fromURL(firstSearch);
})();
