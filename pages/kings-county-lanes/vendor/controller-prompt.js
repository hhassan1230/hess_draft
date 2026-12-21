/*!
 * controller-prompt.js — Made in Brooklyn Games
 *
 * Gets the player's controller into a web game on whatever they are playing on, and says plainly
 * when it can't. One prompt, four lanes (controller-prompt-draft.md, 2026-11-06):
 *
 *   handover  the pad is there but the browser keeps it until a switch  (Xbox Edge, Quest, Steam)
 *   press     the pad reaches the page on its first press               (PC, Mac, phones, TVs, Tesla)
 *   reserved  the pad reaches the page but the browser keeps buttons    (Switch, Switch 2)
 *   pointer   the browser keeps the whole pad for its pointer           (PS5, PS4, refused frames)
 *   nogo      the browser can't draw the game: a courtesy card + QR     (PS3, Vita, Wii U, 3DS, no WebGL)
 *
 * Three states on screen: the flash (4 s, a draining honey bar), the corner chip that waits for the
 * pad, and "Controller's in" (3 s). ES5 on purpose, so the courtesy card still runs on a PS3.
 *
 * QR encoder after Project Nayuki's "QR Code generator library" (MIT): byte mode, ECC M, versions 1-10.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.ControllerPrompt = api; }
}(typeof window !== 'undefined' ? window : this, function (root) {
  'use strict';

  var VERSION = '1.0.2';

  // ------------------------------------------------------------------------------------------ utils
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function extend(a) {
    for (var i = 1; i < arguments.length; i++) {
      var b = arguments[i];
      if (b) { for (var k in b) { if (has(b, k)) { a[k] = b[k]; } } }
    }
    return a;
  }
  function idxOf(arr, v) { for (var i = 0; i < arr.length; i++) { if (arr[i] === v) { return i; } } return -1; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function nowMs() {
    var p = root && root.performance;
    return (p && p.now) ? p.now() : new Date().getTime();
  }

  // ------------------------------------------------------------------------------------------ detect
  // The browser's name decides the lane; two probes adjust it (touch points, and whether the page may
  // read pads at all). Order matters: an Xbox says "Windows", a Tesla and a Quest say "Linux".
  var FAMILY_OF = {
    xbox: 'xbox', 'steam': 'xbox', 'steam-bigpicture': 'xbox',
    ps5: 'playstation', ps4: 'playstation', ps3: 'playstation', psvita: 'playstation', psp: 'playstation',
    'switch': 'nintendo', switch2: 'nintendo', wiiu: 'nintendo', '3ds': 'nintendo', wii: 'nintendo'
  };
  var MAP_OF = { 'switch': 'nintendo-browser', switch2: 'nintendo-browser', ps5: 'ps-browser', ps4: 'ps-browser' };
  // Words only a TV, a TV box or a projector puts in its name. A maker's name alone is not one: TCL and NVIDIA (SHIELD)
  // make phones and tablets too, and a TV that names nothing still has no touchscreen and no "Mobile" (see detect).
  var TV_HINT = /\bTV\b|Android ?TV|Google ?TV|BRAVIA|Chromecast|MiTV|MIBOX|XGIMI|Nebula|SmartTV|SMART-TV|HbbTV|DTV/i;

  function detect(ua, env) {
    ua = String(ua || '');
    env = env || {};
    var tp = +env.touchPoints || 0;
    var sw = +env.screenW || 0, sh = +env.screenH || 0;
    var p = {
      id: 'desktop', name: 'this browser', kind: 'desktop', lane: 'press', bigScreen: false, map: 'default',
      family: null, touch: tp > 0, backGuard: false, deckHint: false, deckLikely: false,
      padAccess: env.padAccess || 'ok', ua: ua
    };
    function set(o) { extend(p, o); }
    var m, nf, nb;

    if (/Xbox/i.test(ua)) {
      if (/MSIE|Trident/i.test(ua) && !/Xbox One|Xbox Series|Edg/i.test(ua)) {
        set({ id: 'xbox360', name: 'Xbox 360', kind: 'console', lane: 'nogo' });
      } else {
        set({ id: 'xbox', name: 'Xbox', kind: 'console', lane: 'handover' });
      }
    } else if (/PlayStation 5/i.test(ua)) {
      set({ id: 'ps5', name: 'PS5', kind: 'console', lane: 'pointer' });
    } else if (/PlayStation 4/i.test(ua)) {
      set({ id: 'ps4', name: 'PS4', kind: 'console', lane: 'pointer' });
    } else if (/PlayStation 3/i.test(ua)) {
      set({ id: 'ps3', name: 'PS3', kind: 'console', lane: 'nogo' });
    } else if (/PlayStation Vita/i.test(ua)) {
      set({ id: 'psvita', name: 'PS Vita', kind: 'handheld', lane: 'nogo' });
    } else if (/PlayStation Portable|\bPSP\b/i.test(ua)) {
      set({ id: 'psp', name: 'PSP', kind: 'handheld', lane: 'nogo' });
    } else if (/Nintendo Switch/i.test(ua)) {
      // Switchbrew: the Switch 2's browser has newer NF (7.x) and NintendoBrowser (5.2+) builds.
      m = /NF\/(\d+)/.exec(ua); nf = m ? +m[1] : 0;
      m = /NintendoBrowser\/(\d+)\.(\d+)/.exec(ua); nb = m ? (+m[1] * 100 + +m[2]) : 0;
      if (nf >= 7 || nb >= 502) {
        set({ id: 'switch2', name: 'Switch 2', kind: 'console', lane: 'reserved' });
      } else {
        set({ id: 'switch', name: 'Switch', kind: 'console', lane: 'reserved' });
      }
    } else if (/Nintendo Wii ?U/i.test(ua)) {
      set({ id: 'wiiu', name: 'Wii U', kind: 'console', lane: 'nogo' });
    } else if (/Nintendo 3DS/i.test(ua)) {
      set({ id: '3ds', name: '3DS', kind: 'handheld', lane: 'nogo' });
    } else if (/Nintendo (Wii|DSi)/i.test(ua)) {
      set({ id: 'wii', name: 'Wii', kind: 'console', lane: 'nogo' });
    } else if (/Valve Steam Tenfoot/i.test(ua)) {
      set({ id: 'steam-bigpicture', name: 'Steam Big Picture', kind: 'tv', lane: 'handover' });
    } else if (/Valve Steam (GameOverlay|Client)/i.test(ua)) {
      set({ id: 'steam', name: 'Steam', kind: /Linux/i.test(ua) ? 'handheld' : 'desktop', lane: 'handover' });
    } else if (/OculusBrowser|\bQuest\b/i.test(ua)) {
      set({ id: 'quest', name: 'Quest', kind: 'vr', lane: 'handover' });
    } else if (/PicoBrowser|Pico Neo|Pico 4/i.test(ua)) {
      set({ id: 'pico', name: 'Pico', kind: 'vr', lane: 'press' });
    } else if (/Tesla\/|QtCarBrowser/i.test(ua)) {
      set({ id: 'tesla', name: 'Tesla', kind: 'car', lane: 'press' });
    } else if (/Tizen/i.test(ua) && !/Mobile/i.test(ua)) {
      set({ id: 'samsung-tv', name: 'Samsung TV', kind: 'tv', lane: 'press' });
    } else if (/Web0S|WebOS|NetCast/i.test(ua)) {
      set({ id: 'lg-tv', name: 'LG TV', kind: 'tv', lane: 'press' });
    } else if (/VIDAA|Hisense/i.test(ua)) {
      set({ id: 'hisense-tv', name: 'Hisense TV', kind: 'tv', lane: 'press' });
    } else if (/\bAFT[A-Z0-9]{1,8}\b/.test(ua)) {
      set({ id: 'firetv', name: 'Fire TV', kind: 'tv', lane: 'press' });
    } else if (/Android/i.test(ua) && (TV_HINT.test(ua) || (!/Mobile/i.test(ua) && tp === 0))) {
      set({ id: 'android-tv', name: 'TV or projector', kind: 'tv', lane: 'press' });
    } else if (/iPhone|iPod/i.test(ua)) {
      set({ id: 'iphone', name: 'iPhone', kind: 'phone' });
    } else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && tp > 1)) {
      set({ id: 'ipad', name: 'iPad', kind: 'tablet' });
    } else if (/Android/i.test(ua)) {
      if (/Mobile/i.test(ua)) { set({ id: 'android-phone', name: 'phone', kind: 'phone' }); } else { set({ id: 'android-tablet', name: 'tablet', kind: 'tablet' }); }
    } else if (/CrOS/i.test(ua)) {
      set({ id: 'chromeos', name: 'Chromebook', kind: 'desktop' });
    } else if (/Macintosh|Mac OS X/i.test(ua)) {
      set({ id: 'mac', name: 'Mac', kind: 'desktop' });
    } else if (/Windows/i.test(ua)) {
      set({ id: 'windows', name: 'PC', kind: 'desktop' });
    } else if (/Linux|X11/i.test(ua)) {
      // A Steam Deck's Chrome is Chrome on Linux. Its 1280x800 screen is the only tell.
      set({ id: 'linux', name: 'PC', kind: 'desktop', deckHint: true,
            deckLikely: (sw === 1280 && sh === 800) || (sw === 800 && sh === 1280) });
    } else if (/SMART-?TV|SmartTV|HbbTV|NetTV|Viera|AQUOS|TV Safari|CrKey|Roku/i.test(ua)) {
      set({ id: 'tv', name: 'TV', kind: 'tv', lane: 'press' });
    }

    p.family = FAMILY_OF[p.id] || null;
    p.map = MAP_OF[p.id] || 'default';
    p.bigScreen = p.kind === 'console' || p.kind === 'tv';
    p.backGuard = p.kind === 'console' || p.kind === 'tv';
    // A page that may not read pads (a frame without the permission, or no Gamepad API at all) can't
    // promise a console player a pad: the pointer card says so instead of teaching a switch.
    if (p.padAccess !== 'ok' && (p.lane === 'handover' || p.lane === 'reserved')) { p.lane = 'pointer'; }
    return p;
  }

  // ------------------------------------------------------------------------------------------ pads
  // Standard-mapping indices, named the way each maker prints them.
  var LABELS = {
    xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Xbox', 'Share'],
    playstation: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'Up', 'Down', 'Left', 'Right', 'PS', 'Touchpad'],
    nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Home', 'Capture']
  };
  // v24's rule: the letter printed on the pad. A jumps, B acts, X (Square, Y) also acts, Menu opens.
  var MAPS = {
    xbox: { jump: 'A', act: 'B', act2: 'X', menu: 'Menu', reserved: [] },
    playstation: { jump: 'Cross', act: 'Circle', act2: 'Square', menu: 'Options', reserved: [] },
    nintendo: { jump: 'A', act: 'B', act2: 'Y', menu: 'Plus', reserved: [] },
    // The Switch's browser: B goes back, X asks to close the browser, + opens page info.
    'nintendo-browser': { family: 'nintendo', jump: 'A', act: 'Y', act2: null, menu: 'Minus', reserved: ['B', 'X', 'Plus', 'Home', 'Capture'] },
    // The PlayStation browsers: Options opens the browser's menu, Create/Share and PS belong to the
    // system, L3 and R3 zoom, and Circle is back in the system's own lists. All unverified: a safe map.
    'ps-browser': { family: 'playstation', jump: 'Cross', act: 'Square', act2: null, menu: 'Triangle', reserved: ['Circle', 'Options', 'Create', 'L3', 'R3', 'PS'] }
  };

  function vendorOf(id) {
    var m = /vendor:?\s*([0-9a-f]{1,4})/i.exec(id) || /^([0-9a-f]{1,4})-[0-9a-f]{1,4}-/i.exec(id);
    if (!m) { return ''; }
    var v = m[1].toLowerCase();
    while (v.length < 4) { v = '0' + v; }
    return v;
  }

  function family(id) {
    var s = String(id || ''), v = vendorOf(s);
    if (v === '054c' || /dualsense|dualshock|playstation|\bps[345]\b/i.test(s)) { return 'playstation'; }
    if (v === '057e' || /nintendo|joy-?con|\bswitch\b/i.test(s) || (!v && /pro controller/i.test(s))) { return 'nintendo'; }
    return 'xbox';
  }

  function mapFor(platformId, fam) {
    var name = MAP_OF[platformId] || 'default';
    var f = FAMILY_OF[platformId] || (fam === 'playstation' || fam === 'nintendo' ? fam : 'xbox');
    var spec = name === 'default' ? MAPS[f] : MAPS[name];
    function b(label) { return label ? { label: label, index: idxOf(LABELS[f], label) } : null; }
    var res = [];
    for (var i = 0; i < spec.reserved.length; i++) { res.push(b(spec.reserved[i])); }
    return { name: name, family: f, jump: b(spec.jump), act: b(spec.act), act2: b(spec.act2), menu: b(spec.menu), reserved: res };
  }

  // Reading pads, v24's rules: a press is a button going down (or already down when the pad is first
  // seen), or a stick on a standard pad pushed past half from below half. A device that only rests off
  // centre takes nothing over; a pad without the standard layout counts by its buttons only.
  var PUSH = 0.5, ECHO_MS = 150;
  function newScan() { return { pads: {}, lastEvent: -1e9, held: false }; }
  function btnDown(b) {
    if (b === null || b === undefined) { return false; }
    if (typeof b === 'number') { return b > 0.5; }
    return b.pressed === true || b.value > 0.5;
  }
  function scan(st, list, t) {
    var r = { pressed: false, pad: null, gone: [] }, seen = {}, held = false;
    if (list && typeof list.length === 'number') {
      for (var i = 0; i < list.length; i++) {
        var g = list[i];
        if (!g || g.connected === false) { continue; }
        var key = String(g.index !== undefined && g.index !== null ? g.index : i);
        seen[key] = true;
        var prev = st.pads[key], std = g.mapping === 'standard', pressed = false, changed = false;
        var bs = [], ax = [], nb = g.buttons ? g.buttons.length : 0, na = g.axes ? g.axes.length : 0;
        for (var b = 0; b < nb; b++) {
          var down = btnDown(g.buttons[b]), was = prev ? !!prev.b[b] : false;
          bs.push(down);
          if (down) { held = true; }
          if (down && !was) { pressed = true; }
          if (prev && down !== was) { changed = true; }
        }
        for (var a = 0; a < na; a++) { ax.push(+g.axes[a] || 0); }
        if (std) {
          for (var s = 0; s < Math.min(4, na); s++) {
            var over = Math.abs(ax[s]) >= PUSH, wasOver = prev ? Math.abs(prev.a[s] || 0) >= PUSH : false;
            if (over && !wasOver) { pressed = true; }
          }
        }
        if (pressed && !r.pad) { r.pad = { index: +key, id: g.id, mapping: g.mapping }; }
        if (pressed) { r.pressed = true; }
        if (pressed || changed) { st.lastEvent = t; }
        st.pads[key] = { b: bs, a: ax, id: g.id, mapping: g.mapping };
      }
    }
    for (var k in st.pads) { if (has(st.pads, k) && !seen[k]) { r.gone.push(+k); delete st.pads[k]; } }
    st.held = held;
    return r;
  }
  // A click or key that lands while a pad button is held, or within 150 ms of one changing, is the
  // pad's own press arriving a second way (v24's same-press rule, widened to clicks for the Switch).
  function isEcho(st, t) { return st.held || (t - st.lastEvent) <= ECHO_MS; }

  // ------------------------------------------------------------------------------------------ words
  // Defaults are Place of Sands' voice (the mockups and the draft). Another game passes roles, place
  // and words overrides.
  var SAY = { Menu: '☰', View: '⧉', Plus: '+', Minus: '−' };
  function say(label) { return SAY[label] || label; }

  function words(p, fam, opts) {
    opts = opts || {};
    var roles = extend({ jump: 'jumps', act: 'talks', menu: 'opens Totals', menuShort: 'Totals' }, opts.roles);
    var place = opts.place || 'the block';
    var M = mapFor(p.id, fam || p.family || 'xbox');
    var J = say(M.jump.label), A = say(M.act.label), N = say(M.menu.label);
    var legend = [
      { role: 'jump', label: M.jump.label, verb: roles.jump },
      { role: 'act', label: M.act.label, verb: roles.act },
      { role: 'menu', label: M.menu.label, verb: roles.menu }
    ];
    var named = p.kind === 'console' || p.kind === 'handheld' || p.kind === 'tv' || p.kind === 'car' || p.kind === 'vr';
    var W = {
      map: M, legend: legend,
      legendText: J + ' ' + roles.jump + ' · ' + A + ' ' + roles.act + ' · ' + N + ' ' + roles.menu,
      flash: null, pointer: null,
      nogo: {
        eyebrow: (named ? 'The ' + p.name + '’s browser' : 'This browser') + ' can’t draw ' + place + '.',
        title: 'Play it on your phone.',
        body: 'Scan the code, or type the address. Ten minutes, give or take.',
        qrNote: 'scan → play on your phone'
      },
      chip: { wait: '', 'in': 'Controller’s in', deck: '', pointer: '' },
      hero: { title: 'CONTROLLER’S IN.', sub: '' },
      plaque: { wait: '', 'in': 'The pad’s yours. ' + J + ' steps through.', pointer: 'Point and tap to play.' },
      howto: ['Got a pad? Press any button.']
    };
    var deckCard = {
      eyebrow: 'On a Steam Deck?', title: 'Hand the pad to the browser.',
      body: 'Press the Steam button, open Controller settings, and pick Gamepad with Mouse Trackpad.',
      bold: ['Gamepad with Mouse Trackpad'], art: 'deck', notes: ['Steam button → Controller settings']
    };

    if (p.kind === 'tv' && p.lane === 'press') {
      W.howto = ['Pair a pad in your TV’s Bluetooth settings, then press any button.'];
    }
    if (p.deckHint) {
      W.howto.push('Steam Deck? Steam button → Controller settings → Gamepad with Mouse Trackpad.');
      W.chip.deck = 'Steam Deck? Controller settings → Gamepad with Mouse Trackpad';
      W.flash = deckCard;
    }

    if (p.id === 'xbox') {
      W.flash = {
        eyebrow: 'On an Xbox? For the true experience:', title: 'Turn on game controls.',
        body: 'Hold ☰ on the pad till Edge asks, pick Use game controls, and ' + place + ' is all yours.',
        bold: ['☰', 'Use game controls'], art: 'xbox',
        notes: ['hold ☰ till Edge asks', 'then pick this'], pill: 'Use game controls',
        arrow: 'red X: Edge still has the pad'
      };
      W.chip.wait = 'Edge’s still got the pad — hold ☰';
      W.plaque.wait = 'Controller moving a pointer? Hold ☰ and Edge hands it to the game.';
    } else if (p.id === 'switch' || p.id === 'switch2') {
      W.flash = {
        eyebrow: 'On a ' + p.name + '? The browser keeps B, X and\u00a0+.',
        title: J + ' ' + roles.jump + '. ' + A + ' ' + roles.act + '.',
        body: 'B goes back a page and X closes the browser, so ' + place + ' plays on ' + J + ', ' + A + ' and ' + N + '. Press ' + J + ' to start.',
        bold: [J + ', ' + A + ' and ' + N], art: 'switch',
        notes: [J + ' · ' + A + ' · ' + N + ' are yours', 'B · X · + are the browser’s']
      };
      W.chip.wait = p.name + ' browser · press ' + J;
      W.chip['in'] = p.name + ' browser · ' + J + ' ' + roles.jump + ' · ' + A + ' ' + roles.act + ' · ' + N + ' ' + roles.menuShort;
      W.hero.sub = 'B and X belong to the browser here, so the game leaves them alone.';
      W.plaque.wait = 'B and X belong to the browser here. Press ' + J + ' to start.';
      W.plaque['in'] = 'B and X belong to the browser here. ' + J + ' ' + roles.jump + ', ' + A + ' ' + roles.act + '.';
    } else if (p.id === 'quest') {
      W.flash = {
        eyebrow: 'On a Quest?', title: 'Hand the pad to the game.',
        body: 'Pair it under Settings → Devices → Gamepad, turn off “Use the gaze cursor”, then press any button.',
        bold: ['Settings → Devices → Gamepad', 'Use the gaze cursor'], art: 'quest',
        notes: ['the hand controllers only point']
      };
      W.chip.wait = 'Quest: pair a pad, gaze cursor off';
      W.plaque.wait = 'Hand controllers only point. Pair a pad and press any button.';
    } else if (p.id === 'steam' || p.id === 'steam-bigpicture') {
      W.flash = deckCard;
      W.chip.wait = 'Steam: Controller settings → Gamepad with Mouse Trackpad';
      W.plaque.wait = 'Pad steering a pointer? Steam button → Controller settings → Gamepad with Mouse Trackpad.';
    } else if (p.id === 'ps5' || p.id === 'ps4') {
      W.hero.sub = 'Circle and Options belong to the browser here.';
    }

    if (p.lane === 'pointer') {
      if (p.padAccess === 'refused') {
        W.pointer = {
          eyebrow: 'On ' + (p.kind === 'console' ? 'the ' + p.name : 'this screen') + '?',
          title: 'This page can’t hear a controller here.',
          body: 'It’s inside another page that keeps the pad. Open the game on its own — scan the code, or go to the address.',
          legend: 'the pointer walks · A ' + roles.jump + ' · B ' + roles.act, qrNote: 'scan → open it on its own'
        };
        W.chip.pointer = 'This frame keeps the pad · tap for the code';
      } else if (p.padAccess === 'none') {
        W.pointer = {
          eyebrow: 'On ' + (p.kind === 'console' ? 'the ' + p.name : 'this screen') + '?',
          title: 'This browser can’t hear a controller.',
          body: 'Walk with the pointer: hold the stick on the screen, tap A and B. Or scan the code and play on your phone.',
          legend: 'the pointer walks · A ' + roles.jump + ' · B ' + roles.act, qrNote: 'scan → play on your phone'
        };
        W.chip.pointer = 'Pointer mode · tap for the phone code';
      } else {
        W.pointer = {
          eyebrow: p.id === 'ps5' || p.id === 'ps4' ? 'On a PlayStation?' : 'On the ' + p.name + '?',
          title: 'This browser keeps the pad for itself.',
          body: 'Walk with the pointer: hold the stick on the screen, tap A and B. Or scan the code and play on your phone — same block, same sundown.',
          legend: 'the pointer walks · A ' + roles.jump + ' · B ' + roles.act, qrNote: 'scan → play on your phone'
        };
        W.chip.pointer = 'Pointer mode · tap for the phone code';
      }
      W.howto = [W.plaque.pointer];
    } else if (p.lane === 'handover' || p.lane === 'reserved') {
      W.howto = [W.plaque.wait];
    }

    var ov = opts.words;
    if (ov) {
      var layers = [ov.all, ov[p.id]];
      for (var i = 0; i < layers.length; i++) {
        var L = layers[i];
        if (!L) { continue; }
        for (var sec in L) {
          if (!has(L, sec)) { continue; }
          if (W[sec] && typeof W[sec] === 'object' && !(W[sec] instanceof Array) && typeof L[sec] === 'object' && !(L[sec] instanceof Array)) {
            W[sec] = extend({}, W[sec], L[sec]);
          } else { W[sec] = L[sec]; }
        }
      }
    }
    return W;
  }

  // ------------------------------------------------------------------------------------------ flow
  // The timeline, independent of the page: tick(t) with the time, view() for what is on screen.
  var TIMING = { flashDelay: 1500, flash: 4000, pointerFlash: 8000, hero: 3000, deckAfter: 8000 };

  function Flow(p, o) {
    o = o || {};
    this.p = p;
    this.t = extend({}, TIMING, o.timing);
    this.t.flash = clamp(this.t.flash, 3000, 5000);
    this.repeat = !!o.seen;           // a second load in this tab: nothing on load
    this.marked = false;
    this.title0 = null;
    this.pad = 'none';                // none | in | out
    this.everIn = false;
    this.family = null;
    this.card = null; this.cardStart = 0; this.cardLen = 0; this.cardLeft = 0; this.held = false;
    this.autoDone = false; this.autoShown = false; this.forceChip = false;
    this.heroUntil = -1;
    this.nogo = p.lane === 'nogo' ? 'old' : null;
    this.lastT = 0;
    this.listeners = {};
  }
  Flow.prototype.on = function (name, fn) { (this.listeners[name] = this.listeners[name] || []).push(fn); return this; };
  Flow.prototype.emit = function (name, a) {
    var l = this.listeners[name] || [];
    for (var i = 0; i < l.length; i++) { l[i](a); }
  };
  Flow.prototype.flashes = function () { var l = this.p.lane; return l === 'handover' || l === 'reserved' || l === 'pointer'; };
  Flow.prototype.cardKind = function () { return this.p.lane === 'pointer' ? 'pointer' : 'flash'; };
  Flow.prototype.mark = function () { if (!this.marked) { this.marked = true; this.emit('seen'); } };
  Flow.prototype.openCard = function (kind, t) {
    this.card = kind; this.cardStart = t; this.held = false;
    this.cardLen = this.cardLeft = kind === 'pointer' ? this.t.pointerFlash : this.t.flash;
  };
  Flow.prototype.titleReady = function (t) { if (this.title0 === null) { this.title0 = t; } };
  Flow.prototype.tick = function (t) {
    this.lastT = t;
    if (this.nogo) { return; }
    if (!this.autoDone && this.title0 !== null) {
      if (!this.flashes() || this.repeat || this.everIn) {
        this.autoDone = true;
      } else if (t >= this.title0 + this.t.flashDelay) {
        this.autoDone = true; this.autoShown = true;
        this.openCard(this.cardKind(), t);
        this.mark();
      }
    }
    if (this.card && !this.held && t - this.cardStart >= this.cardLeft) { this.card = null; }
  };
  Flow.prototype.hold = function (on, t) {
    if (!this.card) { return; }
    if (on && !this.held) {
      this.cardLeft = Math.max(0, this.cardLeft - (t - this.cardStart));
      this.cardStart = t; this.held = true;
    } else if (!on && this.held) {
      this.cardStart = t; this.held = false;
    }
  };
  Flow.prototype.padIn = function (t, info) {
    if (this.pad === 'in') { return; }
    var first = !this.everIn;
    this.pad = 'in'; this.everIn = true; this.autoDone = true;
    this.family = (info && info.family) || this.family;
    if (this.nogo) { return; }
    this.card = null; this.forceChip = false;
    if (first && !this.repeat) { this.heroUntil = t + this.t.hero; this.mark(); }
    this.emit('padin', info);
  };
  Flow.prototype.padOut = function (t) {
    if (this.pad !== 'in') { return; }
    this.pad = 'out'; this.heroUntil = Math.min(this.heroUntil, t);
    this.emit('padout');
  };
  Flow.prototype.cantDraw = function (t, reason) { this.nogo = reason || 'webgl'; this.card = null; this.heroUntil = -1; };
  Flow.prototype.replay = function (t) {
    if (this.nogo || this.pad === 'in') { return; }
    if (!this.flashes() && !this.p.deckHint) { return; }
    this.openCard(this.cardKind(), t);
  };
  // The game has moved on (its Step through): a card that is up goes, and one still due never opens over the game.
  Flow.prototype.dismiss = function () { this.autoDone = true; if (this.card) { this.card = null; } };
  Flow.prototype.show = function (name, t) {
    // Test hook for promo captures (PS.prompt.show): force a state; not for live play.
    this.nogo = this.p.lane === 'nogo' ? 'old' : null;
    this.card = null; this.heroUntil = -1; this.forceChip = false; this.pad = 'none'; this.autoDone = true;
    this.lastT = t;
    if (name === 'flash') { this.openCard('flash', t); } else if (name === 'pointer') { this.openCard('pointer', t); } else if (name === 'chip') { this.forceChip = true; } else if (name === 'in') { this.pad = 'in'; this.heroUntil = t + this.t.hero; } else if (name === 'nogo') { this.nogo = 'forced'; }
  };
  Flow.prototype.view = function () {
    var t = this.lastT, v = { card: null, bar: 0, chip: null, hero: false, reason: null, lane: this.p.lane, pad: this.pad };
    if (this.nogo) { v.card = 'nogo'; v.reason = this.nogo; return v; }
    if (this.card) {
      v.card = this.card;
      var left = this.held ? this.cardLeft : Math.max(0, this.cardLeft - (t - this.cardStart));
      v.bar = this.cardLen ? left / this.cardLen : 0;
    }
    v.hero = this.heroUntil > t;
    if (this.pad === 'in') {
      v.chip = 'in';
    } else if (!this.card && (this.forceChip || (this.autoShown && !this.everIn && !this.repeat))) {
      v.chip = this.p.lane === 'pointer' ? 'pointer' : 'wait';
    } else if (!this.card && this.p.deckLikely && !this.everIn && !this.repeat && this.title0 !== null && t >= this.title0 + this.t.deckAfter) {
      v.chip = 'deck';
    }
    return v;
  };

  // ------------------------------------------------------------------------------------------ qr
  var QR_ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];   // ECC M codewords per block, v1-10
  var QR_BLK = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];             // ECC M blocks, v1-10
  function qrRaw(ver) {
    var r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var na = Math.floor(ver / 7) + 2;
      r -= (25 * na - 10) * na - 55;
      if (ver >= 7) { r -= 36; }
    }
    return r;
  }
  function qrData(ver) { return Math.floor(qrRaw(ver) / 8) - QR_ECC[ver] * QR_BLK[ver]; }
  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z;
  }
  function rsDivisor(deg) {
    var res = [], i, j, r = 1;
    for (i = 0; i < deg - 1; i++) { res.push(0); }
    res.push(1);
    for (i = 0; i < deg; i++) {
      for (j = 0; j < res.length; j++) {
        res[j] = gfMul(res[j], r);
        if (j + 1 < res.length) { res[j] ^= res[j + 1]; }
      }
      r = gfMul(r, 0x02);
    }
    return res;
  }
  function rsRemainder(data, div) {
    var res = [], i, j;
    for (i = 0; i < div.length; i++) { res.push(0); }
    for (i = 0; i < data.length; i++) {
      var f = data[i] ^ res.shift();
      res.push(0);
      for (j = 0; j < div.length; j++) { res[j] ^= gfMul(div[j], f); }
    }
    return res;
  }
  function qrAlign(ver, size) {
    if (ver === 1) { return []; }
    var na = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2, res = [6];
    for (var pos = size - 7; res.length < na; pos -= step) { res.splice(1, 0, pos); }
    return res;
  }
  function qrMaskBit(m, x, y) {
    switch (m) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return x * y % 2 + x * y % 3 === 0;
      case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
      default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
    }
  }

  function qr(text) {
    var u = unescape(encodeURIComponent(String(text))), data = [], i, j, x, y;
    for (i = 0; i < u.length; i++) { data.push(u.charCodeAt(i)); }
    var ver = 0;
    for (var v = 1; v <= 10; v++) {
      if (4 + (v <= 9 ? 8 : 16) + data.length * 8 <= qrData(v) * 8) { ver = v; break; }
    }
    if (!ver) { throw new Error('QR: text too long (' + data.length + ' bytes; this encoder stops at 213)'); }

    var bits = [];
    function put(val, len) { for (var k = len - 1; k >= 0; k--) { bits.push((val >>> k) & 1); } }
    put(4, 4); put(data.length, ver <= 9 ? 8 : 16);
    for (i = 0; i < data.length; i++) { put(data[i], 8); }
    var cap = qrData(ver) * 8;
    put(0, Math.min(4, cap - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) { put(pad, 8); }
    var cw = [];
    for (i = 0; i < bits.length; i += 8) { var c = 0; for (j = 0; j < 8; j++) { c = (c << 1) | bits[i + j]; } cw.push(c); }

    var nb = QR_BLK[ver], ecl = QR_ECC[ver], raw = Math.floor(qrRaw(ver) / 8);
    var nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDivisor(ecl), blocks = [], k = 0;
    for (i = 0; i < nb; i++) {
      var dat = cw.slice(k, k + shortLen - ecl + (i < nShort ? 0 : 1));
      k += dat.length;
      var ecc = rsRemainder(dat, div);
      if (i < nShort) { dat.push(0); }
      blocks.push(dat.concat(ecc));
    }
    var all = [];
    for (i = 0; i < blocks[0].length; i++) {
      for (j = 0; j < blocks.length; j++) {
        if (i !== shortLen - ecl || j >= nShort) { all.push(blocks[j][i]); }
      }
    }

    var size = ver * 4 + 17, mod = [], fn = [];
    for (y = 0; y < size; y++) { mod.push([]); fn.push([]); for (x = 0; x < size; x++) { mod[y].push(false); fn[y].push(false); } }
    function setF(cx, cy, dark) { mod[cy][cx] = dark; fn[cy][cx] = true; }
    for (i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
          if (xx >= 0 && xx < size && yy >= 0 && yy < size) { setF(xx, yy, d !== 2 && d !== 4); }
        }
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var al = qrAlign(ver, size), na = al.length;
    for (i = 0; i < na; i++) {
      for (j = 0; j < na; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) { continue; }
        for (var ady = -2; ady <= 2; ady++) {
          for (var adx = -2; adx <= 2; adx++) { setF(al[i] + adx, al[j] + ady, Math.max(Math.abs(adx), Math.abs(ady)) !== 1); }
        }
      }
    }
    function drawFormat(mask) {
      var d = mask, rem = d;                                  // ECC M's two format bits are 00
      for (var q = 0; q < 10; q++) { rem = (rem << 1) ^ ((rem >>> 9) * 0x537); }
      var fb = ((d << 10) | rem) ^ 0x5412, g;
      for (q = 0; q <= 5; q++) { setF(8, q, ((fb >>> q) & 1) !== 0); }
      setF(8, 7, ((fb >>> 6) & 1) !== 0); setF(8, 8, ((fb >>> 7) & 1) !== 0); setF(7, 8, ((fb >>> 8) & 1) !== 0);
      for (q = 9; q < 15; q++) { setF(14 - q, 8, ((fb >>> q) & 1) !== 0); }
      for (q = 0; q < 8; q++) { setF(size - 1 - q, 8, ((fb >>> q) & 1) !== 0); }
      for (q = 8; q < 15; q++) { g = ((fb >>> q) & 1) !== 0; setF(8, size - 15 + q, g); }
      setF(8, size - 8, true);
    }
    drawFormat(0);
    if (ver >= 7) {
      var vr = ver;
      for (i = 0; i < 12; i++) { vr = (vr << 1) ^ ((vr >>> 11) * 0x1F25); }
      var vb = (ver << 12) | vr;
      for (i = 0; i < 18; i++) {
        var vd = ((vb >>> i) & 1) !== 0, va = size - 11 + i % 3, vbb = Math.floor(i / 3);
        setF(va, vbb, vd); setF(vbb, va, vd);
      }
    }
    var bi = 0, total = all.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) { right = 5; }
      for (var vert = 0; vert < size; vert++) {
        for (j = 0; j < 2; j++) {
          x = right - j;
          y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
          if (!fn[y][x] && bi < total) { mod[y][x] = ((all[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; }
        }
      }
    }
    function applyMask(m) {
      for (var yy = 0; yy < size; yy++) { for (var xx = 0; xx < size; xx++) { if (!fn[yy][xx] && qrMaskBit(m, xx, yy)) { mod[yy][xx] = !mod[yy][xx]; } } }
    }
    function penalty() {
      var pen = 0, yy, xx, run, dark = 0;
      for (var dir = 0; dir < 2; dir++) {
        for (yy = 0; yy < size; yy++) {
          run = 1;
          for (xx = 1; xx < size; xx++) {
            var a = dir ? mod[xx][yy] : mod[yy][xx], b = dir ? mod[xx - 1][yy] : mod[yy][xx - 1];
            if (a === b) { run++; } else { if (run >= 5) { pen += run - 2; } run = 1; }
          }
          if (run >= 5) { pen += run - 2; }
          for (xx = 0; xx + 10 < size; xx++) {
            var w = '';
            for (var q = 0; q < 11; q++) { w += (dir ? mod[xx + q][yy] : mod[yy][xx + q]) ? '1' : '0'; }
            if (w === '10111010000' || w === '00001011101') { pen += 40; }
          }
        }
      }
      for (yy = 0; yy < size - 1; yy++) {
        for (xx = 0; xx < size - 1; xx++) {
          var cc = mod[yy][xx];
          if (cc === mod[yy][xx + 1] && cc === mod[yy + 1][xx] && cc === mod[yy + 1][xx + 1]) { pen += 3; }
        }
      }
      for (yy = 0; yy < size; yy++) { for (xx = 0; xx < size; xx++) { if (mod[yy][xx]) { dark++; } } }
      var tot = size * size;
      pen += Math.max(0, Math.ceil(Math.abs(dark * 20 - tot * 10) / tot) - 1) * 10;
      return pen;
    }
    var best = 0, bestPen = Infinity;
    for (var mk = 0; mk < 8; mk++) {
      applyMask(mk); drawFormat(mk);
      var pp = penalty();
      if (pp < bestPen) { bestPen = pp; best = mk; }
      applyMask(mk);
    }
    applyMask(best); drawFormat(best);
    return { version: ver, size: size, modules: mod, mask: best };
  }

  // ------------------------------------------------------------------------------------------ art
  var INK = '#2B1B33', CRAYON = '#C9401A', HONEY = '#F4B53F', MINT = '#57E6C9', PINK = '#FF85C2',
      CREAM = '#FFF7E6', PADC = '#F6EFE2', STICK = '#6B5A75', GREY = '#CFC6BA';
  var FONT_SANS = "'Space Grotesk','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

  function svg(vb, w, h, body, cls) {
    return '<svg aria-hidden="true" focusable="false" class="' + (cls || '') + '" viewBox="' + vb + '" width="' + w + '" height="' + h +
      '" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>';
  }
  function txt(x, y, s, size, fill, weight) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="' + FONT_SANS + '" font-weight="' + (weight || 700) +
      '" font-size="' + size + '" fill="' + fill + '">' + esc(s) + '</text>';
  }
  function padShape(fill) {
    return '<rect x="56" y="62" width="208" height="100" rx="46" fill="' + fill + '"/>' +
      '<ellipse cx="92" cy="152" rx="34" ry="52" transform="rotate(-18 92 152)" fill="' + fill + '"/>' +
      '<ellipse cx="228" cy="152" rx="34" ry="52" transform="rotate(18 228 152)" fill="' + fill + '"/>';
  }
  function padBody() {
    return '<g stroke="' + INK + '" stroke-width="10" stroke-linejoin="round">' + padShape(INK) + '</g>' + padShape(PADC) +
      '<path d="M80 56 c12 -14 40 -16 58 -12" stroke="' + INK + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<path d="M240 56 c-12 -14 -40 -16 -58 -12" stroke="' + INK + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="96" cy="104" r="22" fill="' + INK + '"/><circle cx="96" cy="104" r="13" fill="' + STICK + '"/>' +
      '<circle cx="200" cy="148" r="20" fill="' + INK + '"/><circle cx="200" cy="148" r="12" fill="' + STICK + '"/>' +
      '<rect x="114" y="130" width="12" height="38" rx="2" fill="' + INK + '"/><rect x="101" y="143" width="38" height="12" rx="2" fill="' + INK + '"/>';
  }
  function faceBtn(cx, cy, fill, letter, letterFill, dim) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="11" fill="' + (dim ? GREY : fill) + '" stroke="' + INK + '" stroke-width="3"/>' +
      txt(cx, cy + 4.5, letter, 12, dim ? '#8C8279' : letterFill);
  }
  function menuMark(cx, cy, ring) {
    return (ring ? '<circle cx="' + cx + '" cy="' + cy + '" r="31" fill="none" stroke="' + HONEY + '" stroke-width="3" opacity="0.5"/>' +
      '<circle class="cpx-pulse" cx="' + cx + '" cy="' + cy + '" r="22" fill="none" stroke="' + HONEY + '" stroke-width="6"/>' : '') +
      '<circle cx="' + cx + '" cy="' + cy + '" r="12" fill="' + INK + '"/>' +
      '<rect x="' + (cx - 7) + '" y="' + (cy - 5.5) + '" width="14" height="2.5" fill="' + CREAM + '"/>' +
      '<rect x="' + (cx - 7) + '" y="' + (cy - 1) + '" width="14" height="2.5" fill="' + CREAM + '"/>' +
      '<rect x="' + (cx - 7) + '" y="' + (cy + 3.5) + '" width="14" height="2.5" fill="' + CREAM + '"/>';
  }

  var ART = {
    // The mocked-up pad: the Menu button ringed in honey, a hand note saying hold.
    xbox: function () {
      return svg('0 0 320 220', 320, 220, padBody() +
        '<circle cx="160" cy="80" r="11" fill="none" stroke="' + INK + '" stroke-width="3"/>' +
        '<rect x="127" y="96" width="14" height="11" rx="2" fill="none" stroke="' + INK + '" stroke-width="3"/>' +
        faceBtn(236, 82, HONEY, 'Y', INK) + faceBtn(216, 102, '#4F8FE0', 'X', '#FFFFFF') +
        faceBtn(256, 102, '#E05A4A', 'B', '#FFFFFF') + faceBtn(236, 122, '#4FAE63', 'A', '#FFFFFF') +
        menuMark(186, 102, true) +
        '<path d="M250 42 c-10 10 -22 22 -36 36" stroke="' + CRAYON + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<polygon points="214,78 228,72 220,64" fill="' + CRAYON + '"/>' +
        '<text x="262" y="40" text-anchor="middle" font-family="Caveat,\'Segoe Print\',\'Comic Sans MS\',cursive" font-weight="700" font-size="30" fill="' + CRAYON + '">hold</text>', 'cpx-art');
    },
    // Two pad halves in the house palette (not anyone's colours): A, Y and − ringed, B, X and + greyed.
    'switch': function () {
      function half(x, rail) {
        return '<rect x="' + x + '" y="18" width="84" height="188" rx="38" fill="' + INK + '"/>' +
          '<rect x="' + (x + 5) + '" y="23" width="74" height="178" rx="33" fill="' + PADC + '"/>' +
          '<rect x="' + (rail ? x + 64 : x + 5) + '" y="58" width="15" height="108" fill="' + (rail ? PINK : MINT) + '" opacity="0.85"/>';
      }
      function ring(cx, cy) { return '<circle class="cpx-pulse" cx="' + cx + '" cy="' + cy + '" r="17" fill="none" stroke="' + HONEY + '" stroke-width="5"/>'; }
      return svg('0 0 320 220', 320, 220,
        half(66, false) + half(170, true) +
        '<circle cx="108" cy="78" r="18" fill="' + INK + '"/><circle cx="108" cy="78" r="11" fill="' + STICK + '"/>' +
        '<circle cx="108" cy="124" r="7" fill="' + INK + '"/><circle cx="108" cy="152" r="7" fill="' + INK + '"/>' +
        '<circle cx="94" cy="138" r="7" fill="' + INK + '"/><circle cx="122" cy="138" r="7" fill="' + INK + '"/>' +
        ring(132, 40) + '<rect x="125" y="37.5" width="14" height="5" rx="1" fill="' + INK + '"/>' +
        '<circle cx="190" cy="40" r="9" fill="' + GREY + '" stroke="' + INK + '" stroke-width="2"/>' + txt(190, 45, '+', 14, '#8C8279') +
        ring(234, 82) + ring(190, 82) +
        faceBtn(212, 60, '', 'X', '', true) + faceBtn(234, 82, HONEY, 'A', INK) +
        faceBtn(212, 104, '', 'B', '', true) + faceBtn(190, 82, HONEY, 'Y', INK) +
        '<circle cx="212" cy="150" r="18" fill="' + INK + '"/><circle cx="212" cy="150" r="11" fill="' + STICK + '"/>', 'cpx-art');
    },
    quest: function () {
      return svg('0 0 320 220', 320, 220,
        '<path d="M70 70 C 40 70 30 40 70 30 L250 30 C 290 40 280 70 250 70" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
        '<rect x="62" y="44" width="196" height="84" rx="36" fill="' + INK + '"/><rect x="68" y="50" width="184" height="72" rx="30" fill="' + PADC + '"/>' +
        '<circle cx="124" cy="86" r="20" fill="' + INK + '"/><circle cx="196" cy="86" r="20" fill="' + INK + '"/>' +
        '<circle cx="118" cy="80" r="5" fill="' + MINT + '"/><circle cx="190" cy="80" r="5" fill="' + MINT + '"/>' +
        '<g transform="translate(96 132) scale(0.4)">' + padBody() + '</g>' +
        '<path d="M214 168 q14 -12 0 -24 M226 176 q24 -20 0 -40" fill="none" stroke="' + HONEY + '" stroke-width="5" stroke-linecap="round"/>', 'cpx-art');
    },
    deck: function () {
      return svg('0 0 320 220', 320, 220,
        '<rect x="14" y="52" width="292" height="124" rx="40" fill="' + INK + '"/><rect x="20" y="58" width="280" height="112" rx="34" fill="' + PADC + '"/>' +
        '<rect x="96" y="66" width="128" height="80" rx="6" fill="' + INK + '"/><rect x="102" y="72" width="116" height="68" rx="3" fill="#4A2A6E"/>' +
        '<circle cx="60" cy="88" r="15" fill="' + INK + '"/><circle cx="60" cy="88" r="9" fill="' + STICK + '"/>' +
        '<circle cx="260" cy="88" r="15" fill="' + INK + '"/><circle cx="260" cy="88" r="9" fill="' + STICK + '"/>' +
        '<rect x="44" y="118" width="32" height="32" rx="6" fill="none" stroke="' + INK + '" stroke-width="4"/>' +
        '<rect x="244" y="118" width="32" height="32" rx="6" fill="none" stroke="' + INK + '" stroke-width="4"/>' +
        '<rect x="132" y="150" width="56" height="12" rx="6" fill="' + INK + '"/>' +
        '<circle class="cpx-pulse" cx="160" cy="106" r="20" fill="none" stroke="' + HONEY + '" stroke-width="5"/>' +
        '<circle cx="160" cy="106" r="9" fill="' + HONEY + '"/>', 'cpx-art');
    }
  };

  var DOWN_ARROW = svg('0 0 24 34', 24, 34, '<path d="M12 2 v22 M3 16 l9 10 9 -10" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', 'cpx-down');
  var CURSOR = svg('0 0 32 40', 32, 40, '<path d="M4 2 L4 30 L11 23 L16 36 L22 33 L17 21 L27 21 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>', 'cpx-chip-icon');

  function padIcon(badge) {
    var shapes = '<rect x="6" y="6" width="28" height="12" rx="6"/><ellipse cx="11" cy="18" rx="5" ry="8"/><ellipse cx="29" cy="18" rx="5" ry="8"/>';
    var s = '<g stroke="' + INK + '" stroke-width="4" fill="' + INK + '">' + shapes + '</g><g fill="' + CREAM + '">' + shapes + '</g>' +
      '<rect x="11" y="9" width="2.4" height="8" fill="' + INK + '"/><rect x="8.2" y="11.8" width="8" height="2.4" fill="' + INK + '"/>' +
      '<circle cx="26" cy="11" r="1.7" fill="' + INK + '"/><circle cx="30" cy="14" r="1.7" fill="' + INK + '"/>';
    if (badge === 'x') {
      s += '<circle cx="32" cy="23" r="7" fill="#E8453C" stroke="#FFFFFF" stroke-width="1.5"/><path d="M29 20 l6 6 M35 20 l-6 6" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>';
    } else if (badge === 'ok') {
      s += '<circle cx="32" cy="23" r="7" fill="' + MINT + '" stroke="' + INK + '" stroke-width="1.5"/><path d="M28.5 23 l2.5 2.5 l5 -5" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    } else if (badge === 'dot') {
      s += '<circle class="cpx-pulse" cx="32" cy="23" r="6" fill="' + HONEY + '" stroke="' + INK + '" stroke-width="1.5"/>';
    }
    return svg('0 0 40 30', 40, 30, s, 'cpx-chip-icon');
  }

  function sparkle(left, top, col, size, rot, delay) {
    return '<span class="cpx-spark" style="left:' + left + 'em;top:' + top + 'em;width:' + size + 'em;height:' + size + 'em;-webkit-animation-delay:' + delay + 's;animation-delay:' + delay + 's">' +
      svg('-20 -20 40 40', '100%', '100%', '<path transform="rotate(' + rot + ')" d="M0 -18 L4 -4 L18 0 L4 4 L0 18 L-4 4 L-18 0 L-4 -4 Z" fill="' + col + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>') + '</span>';
  }

  // Button glyphs for legends and for the game's own chips ("Step through" gets its Ⓐ).
  var XBOX_FACE = { A: ['#4FAE63', '#FFFFFF'], B: ['#E05A4A', '#FFFFFF'], X: ['#4F8FE0', '#FFFFFF'], Y: [HONEY, INK] };
  function glyph(fam, label) {
    var inner, bg = INK;
    if (fam === 'xbox' && XBOX_FACE[label]) {
      bg = XBOX_FACE[label][0];
      inner = txt(16, 21.5, label, 15, XBOX_FACE[label][1]);
    } else if (label === 'Menu' || label === 'Options') {
      inner = '<rect x="9" y="10" width="14" height="2.6" fill="' + CREAM + '"/><rect x="9" y="14.7" width="14" height="2.6" fill="' + CREAM + '"/><rect x="9" y="19.4" width="14" height="2.6" fill="' + CREAM + '"/>';
    } else if (label === 'View') {
      inner = '<rect x="8.5" y="9.5" width="10" height="8" rx="1.5" fill="none" stroke="' + CREAM + '" stroke-width="2"/><rect x="13.5" y="14.5" width="10" height="8" rx="1.5" fill="' + INK + '" stroke="' + CREAM + '" stroke-width="2"/>';
    } else if (label === 'Plus') {
      inner = '<path d="M16 9 v14 M9 16 h14" stroke="' + CREAM + '" stroke-width="3" stroke-linecap="round"/>';
    } else if (label === 'Minus') {
      inner = '<path d="M9 16 h14" stroke="' + CREAM + '" stroke-width="3" stroke-linecap="round"/>';
    } else if (label === 'Cross') {
      inner = '<path d="M10.5 10.5 l11 11 M21.5 10.5 l-11 11" stroke="' + CREAM + '" stroke-width="2.6" stroke-linecap="round"/>';
    } else if (label === 'Circle') {
      inner = '<circle cx="16" cy="16" r="6.5" fill="none" stroke="' + CREAM + '" stroke-width="2.6"/>';
    } else if (label === 'Square') {
      inner = '<rect x="10" y="10" width="12" height="12" fill="none" stroke="' + CREAM + '" stroke-width="2.6"/>';
    } else if (label === 'Triangle') {
      inner = '<path d="M16 9 L23 21.5 L9 21.5 Z" fill="none" stroke="' + CREAM + '" stroke-width="2.4" stroke-linejoin="round"/>';
    } else {
      inner = txt(16, 21, label.length > 2 ? label.charAt(0) : label, 14, CREAM);
    }
    return '<svg class="cpx-glyph" role="img" aria-label="' + esc(label) + '" viewBox="0 0 32 32" width="32" height="32" xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="16" cy="16" r="14" fill="' + bg + '" stroke="' + INK + '" stroke-width="2.5"/>' + inner + '</svg>';
  }

  // ------------------------------------------------------------------------------------------ css
  // Sizes are em of a base set from the window (1 em = 19.2 px at 1920x1080, the mockups' scale), so a
  // 4K TV, a 720p TV browser and a phone each get the boards' proportions. No CSS variables or calc:
  // the courtesy card has to lay out on a PS3.
  function css(theme) {
    var T = extend({
      ink: INK, crayon: CRAYON, honey: HONEY, mint: MINT, cream: CREAM,
      serif: "Fraunces,Georgia,'Times New Roman',serif",
      sans: FONT_SANS,
      hand: "Caveat,'Segoe Print','Bradley Hand','Comic Sans MS',cursive",
      display: "'Barlow Condensed','Arial Narrow','Roboto Condensed','Helvetica Neue',Impact,sans-serif"
    }, theme);
    var flex = 'display:-webkit-box;display:-webkit-flex;display:flex;';
    return [
      '.cpx{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;pointer-events:none;font-family:' + T.sans + ';color:' + T.ink + ';line-height:1.2;-webkit-text-size-adjust:100%;text-align:left}',
      '.cpx *{-webkit-box-sizing:border-box;box-sizing:border-box}',
      '.cpx-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}',
      '.cpx-hand{font-family:' + T.hand + ';color:' + T.crayon + ';line-height:1}',
      '.cpx-nohand .cpx-hand{font-family:' + T.sans + ';font-style:italic}',
      '.cpx-nohand .cpx-eyebrow{font-size:1.45em}.cpx-nohand .cpx-legend,.cpx-nohand .cpx-artnote,.cpx-nohand .cpx-chip-text{font-size:1.28em}',
      '.cpx-nohand .cpx-qrnote,.cpx-nohand .cpx-arrow-label{font-size:1.2em}.cpx-nohand .cpx-hero-line{font-size:1.88em}',
      '.cpx-card{position:absolute;left:0;right:0;top:15%;margin:0 auto;width:55.2em;max-width:94%;background:' + T.cream + ';border:.156em solid ' + T.ink + ';border-radius:.625em;box-shadow:.52em .52em 0 ' + T.ink + ';padding:1.77em 2.29em 1.56em 2.08em;' + flex + '-webkit-box-align:center;-webkit-align-items:center;align-items:center}',
      '.cpx-artcol{-webkit-box-flex:0;-webkit-flex:0 0 17.7em;flex:0 0 17.7em;text-align:center;margin-right:1.875em}',
      '.cpx-art{display:block;width:16.7em;height:11.45em;margin:0 auto}',
      '.cpx-artnote{font-size:1.5625em;margin:.2em 0}',
      '.cpx-down{display:block;width:1.25em;height:1.77em;margin:.2em auto}',
      '.cpx-pill{display:inline-block;padding:.6em 1.35em;border-radius:.42em;background:#2B2B30;color:#FFFFFF;font-size:1.25em;font-weight:500;box-shadow:0 0 0 .21em ' + T.mint + '}',
      '.cpx-textcol{-webkit-box-flex:1;-webkit-flex:1 1 auto;flex:1 1 auto;min-width:0}',
      '.cpx-eyebrow{font-size:1.77em;margin:0 0 .35em}',
      '.cpx-title{margin:0;font-family:' + T.serif + ';font-weight:800;font-size:3.125em;line-height:1.02;letter-spacing:-.01em;color:' + T.ink + '}',
      '.cpx-body{margin:.55em 0 0;font-size:1.354em;line-height:1.35}',
      '.cpx-legend{font-size:1.5625em;margin-top:.5em}',
      '.cpx-glyph{display:inline-block;width:1.05em;height:1.05em;vertical-align:-.18em;margin:0 .1em}',
      '.cpx-bar{margin-top:.83em;height:.52em;border-radius:999px;background:#E6D9C3;overflow:hidden}',
      '.cpx-bar i{display:block;height:100%;width:100%;background:' + T.honey + '}',
      '.cpx-pointer,.cpx-nogo,.cpx-chip{pointer-events:auto}',
      '.cpx-qrbox{-webkit-box-flex:0;-webkit-flex:0 0 auto;flex:0 0 auto;text-align:center;margin-left:2.08em}',
      '.cpx-qrpad{display:inline-block;padding:.42em;background:#FFFFFF;border:.156em solid ' + T.ink + ';border-radius:.52em;box-shadow:.31em .31em 0 ' + T.ink + '}',
      '.cpx-qrpad canvas,.cpx-qrpad table{display:block}',
      '.cpx-qrnote{font-size:1.46em;margin-top:.45em}',
      '.cpx-url{font-size:.9em;margin-top:.35em;word-break:break-all}',
      '.cpx-btn{display:inline-block;margin-top:.9em;padding:.5em 1.3em;border:.104em solid ' + T.ink + ';border-radius:.42em;background:' + T.honey + ';color:' + T.ink + ';font:700 1.1em ' + T.sans + ';box-shadow:.21em .21em 0 ' + T.ink + ';cursor:pointer}',
      '.cpx-nogo{position:absolute;left:0;top:0;right:0;bottom:0;overflow:auto;background:#F08A6E;background:-webkit-linear-gradient(top,#C45F72,#F08A6E 42%,#FFC890);background:linear-gradient(#C45F72,#F08A6E 42%,#FFC890)}',
      '.cpx-nogo .cpx-card{position:relative;top:auto;display:block;margin:6% auto 2em;text-align:center;width:40em}',
      '.cpx-nogo .cpx-qrbox{margin:1.2em 0 0}',
      '.cpx-chip{position:absolute;right:3.1em;top:2.9em;' + flex + '-webkit-box-align:center;-webkit-align-items:center;align-items:center;padding:.42em 1.04em .42em .73em;background:' + T.cream + ';border:.104em solid ' + T.ink + ';border-radius:999px;box-shadow:.21em .21em 0 ' + T.ink + ';cursor:pointer;max-width:60%}',
      '.cpx-chip-icon{display:block;width:2.08em;height:1.56em;margin-right:.625em;-webkit-flex:0 0 auto;flex:0 0 auto}',
      '.cpx-chip-text{font-size:1.5625em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.cpx-tv .cpx-chip{right:5%;top:5%}',
      '.cpx-hero{position:absolute;left:0;right:0;top:20%;margin:0 auto;width:51em;max-width:92%;text-align:center}',
      '.cpx-hero-card{position:relative;background:' + T.cream + ';border:.208em solid ' + T.ink + ';box-shadow:.73em .73em 0 ' + T.ink + ';padding:2.08em 2.5em 1.875em;-webkit-transform:rotate(-4deg);transform:rotate(-4deg)}',
      '.cpx-hero-title{font-family:' + T.display + ';font-weight:700;font-stretch:condensed;font-size:8.75em;line-height:.88;letter-spacing:.01em;color:' + T.ink + '}',
      '.cpx-hero-line{font-size:2.29em;margin-top:.35em}',
      '.cpx-hero-sub{font-size:1.25em;margin-top:.6em}',
      '.cpx-spark{position:absolute;display:block}',
      '.cpx-spark svg{display:block}',
      '.cpx-arrow{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}',
      '.cpx-arrow-label{position:absolute;padding:.4em .95em;background:' + T.cream + ';border:.104em solid ' + T.ink + ';border-radius:999px;box-shadow:.21em .21em 0 ' + T.ink + ';white-space:nowrap;font-size:1.46em}',
      '.cpx-narrow .cpx-card{display:block;top:3%;width:92%;padding:1.4em 1.5em 1.3em}',
      '.cpx-narrow .cpx-artcol{margin:0 0 .8em}',
      '.cpx-narrow .cpx-art{width:13em;height:8.9em}',
      '.cpx-narrow .cpx-title{font-size:2.9em}',
      '.cpx-narrow .cpx-body{font-size:1.65em}',
      '.cpx-narrow .cpx-eyebrow{font-size:2.1em}',
      '.cpx-narrow .cpx-legend,.cpx-narrow .cpx-artnote{font-size:1.9em}',
      '.cpx-narrow .cpx-qrbox{margin:1.2em 0 0}',
      '.cpx-narrow .cpx-hero{top:24%}',
      '.cpx-narrow .cpx-hero-title{font-size:5.6em}',
      '.cpx-narrow .cpx-hero-line{font-size:2.2em}',
      '.cpx-narrow .cpx-chip{right:1.2em;top:1.2em;max-width:88%}',
      '.cpx-narrow .cpx-chip-text{font-size:1.9em}',
      '.cpx-narrow .cpx-nogo .cpx-card{width:92%}',
      '@-webkit-keyframes cpx-in{from{opacity:0;-webkit-transform:translateY(-.8em) scale(.97)}to{opacity:1;-webkit-transform:none}}',
      '@keyframes cpx-in{from{opacity:0;transform:translateY(-.8em) scale(.97)}to{opacity:1;transform:none}}',
      '@-webkit-keyframes cpx-pop{0%{opacity:0;-webkit-transform:scale(.55)}60%{opacity:1;-webkit-transform:scale(1.07)}100%{-webkit-transform:scale(1)}}',
      '@keyframes cpx-pop{0%{opacity:0;transform:scale(.55)}60%{opacity:1;transform:scale(1.07)}100%{transform:scale(1)}}',
      '@-webkit-keyframes cpx-twinkle{0%,100%{-webkit-transform:scale(.8) rotate(0)}50%{-webkit-transform:scale(1.18) rotate(18deg)}}',
      '@keyframes cpx-twinkle{0%,100%{transform:scale(.8) rotate(0)}50%{transform:scale(1.18) rotate(18deg)}}',
      '@-webkit-keyframes cpx-pulse{0%,100%{opacity:1}50%{opacity:.3}}',
      '@keyframes cpx-pulse{0%,100%{opacity:1}50%{opacity:.3}}',
      '@-webkit-keyframes cpx-nudge{0%,100%{-webkit-transform:none}25%{-webkit-transform:rotate(-4deg) scale(1.08)}75%{-webkit-transform:rotate(3deg) scale(1.05)}}',
      '@keyframes cpx-nudge{0%,100%{transform:none}25%{transform:rotate(-4deg) scale(1.08)}75%{transform:rotate(3deg) scale(1.05)}}',
      '.cpx-enter{-webkit-animation:cpx-in .38s cubic-bezier(.2,.9,.3,1.2) both;animation:cpx-in .38s cubic-bezier(.2,.9,.3,1.2) both}',
      '.cpx-chip.cpx-enter,.cpx-hero.cpx-enter{-webkit-animation:cpx-pop .42s cubic-bezier(.2,.9,.3,1.25) both;animation:cpx-pop .42s cubic-bezier(.2,.9,.3,1.25) both}',
      '.cpx-leave{-webkit-transition:-webkit-transform .42s ease-in,opacity .42s ease-in;transition:transform .42s ease-in,opacity .42s ease-in;opacity:0}',
      '.cpx-fade{-webkit-transition:opacity .3s ease-out;transition:opacity .3s ease-out;opacity:0}',
      '.cpx-spark{-webkit-animation:cpx-twinkle 1.1s ease-in-out infinite;animation:cpx-twinkle 1.1s ease-in-out infinite}',
      '.cpx-pulse{-webkit-animation:cpx-pulse 1.2s ease-in-out infinite;animation:cpx-pulse 1.2s ease-in-out infinite}',
      '.cpx-chip.cpx-nudge{-webkit-animation:cpx-nudge .5s ease-in-out 2;animation:cpx-nudge .5s ease-in-out 2}',
      '.cpx-reduce *{-webkit-animation:none!important;animation:none!important;-webkit-transition:none!important;transition:none!important}'
    ].join('\n');
  }

  // ------------------------------------------------------------------------------------------ view
  function addClass(el, c) { if ((' ' + el.className + ' ').indexOf(' ' + c + ' ') < 0) { el.className = (el.className ? el.className + ' ' : '') + c; } }
  function delClass(el, c) { el.className = (' ' + el.className + ' ').replace(' ' + c + ' ', ' ').replace(/^\s+|\s+$/g, ''); }
  function toggle(el, c, on) { if (on) { addClass(el, c); } else { delClass(el, c); } }
  function rich(text, bold) {
    var h = esc(text);
    for (var i = 0; bold && i < bold.length; i++) {
      var b = esc(bold[i]), at = h.indexOf(b);
      if (at >= 0) { h = h.slice(0, at) + '<b>' + b + '</b>' + h.slice(at + b.length); }
    }
    return h;
  }
  function shortUrl(u) { return String(u).replace(/^https?:\/\//, '').replace(/\/$/, ''); }

  function qrElement(doc, text, cell) {
    var m;
    try { m = qr(text); } catch (e) { return null; }
    var n = m.size, quiet = 4, side = (n + quiet * 2) * cell, x, y;
    var c = doc.createElement('canvas'), ctx = c.getContext ? c.getContext('2d') : null;
    if (ctx) {
      c.width = side; c.height = side;
      c.style.width = side + 'px'; c.style.height = side + 'px';
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'QR code to ' + shortUrl(text));
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, side, side);
      ctx.fillStyle = INK;
      for (y = 0; y < n; y++) { for (x = 0; x < n; x++) { if (m.modules[y][x]) { ctx.fillRect((x + quiet) * cell, (y + quiet) * cell, cell, cell); } } }
      return c;
    }
    // No canvas: a table of cells still scans.
    var rows = [];
    for (y = -quiet; y < n + quiet; y++) {
      var r = '<tr>';
      for (x = -quiet; x < n + quiet; x++) {
        var dark = y >= 0 && x >= 0 && y < n && x < n && m.modules[y][x];
        r += '<td style="width:' + cell + 'px;height:' + cell + 'px;padding:0;background:' + (dark ? INK : '#FFFFFF') + '"></td>';
      }
      rows.push(r + '</tr>');
    }
    var t = doc.createElement('table');
    t.setAttribute('cellspacing', '0'); t.setAttribute('cellpadding', '0');
    t.style.borderCollapse = 'collapse';
    t.innerHTML = '<tbody>' + rows.join('') + '</tbody>';
    return t;
  }

  function View(win, doc, opts, platform) {
    this.win = win; this.doc = doc; this.opts = opts; this.p = platform;
    this.key = ''; this.cardEl = null; this.chipEl = null; this.heroEl = null; this.arrowEl = null; this.base = 0; this.narrow = false;
    this.noChip = false; this.chipDirty = false;
    var styleId = 'cpx-css';
    if (!doc.getElementById(styleId)) {
      var st = doc.createElement('style');
      st.id = styleId;
      st.appendChild(doc.createTextNode(css(opts.theme)));
      (doc.head || doc.getElementsByTagName('head')[0] || doc.documentElement).appendChild(st);
    }
    var rootEl = this.root = doc.createElement('div');
    rootEl.className = 'cpx' + (platform.kind === 'tv' || platform.kind === 'console' ? ' cpx-tv' : '');
    rootEl.style.zIndex = opts.zIndex;
    this.live = doc.createElement('div');
    this.live.className = 'cpx-live';
    this.live.setAttribute('aria-live', 'polite');
    rootEl.appendChild(this.live);
    // Started from <head> (so a PS3 still gets its card), the body may not exist yet: attach when it does.
    var parent = opts.container || doc.body;
    if (parent) { parent.appendChild(rootEl); } else {
      var attach = function () { (opts.container || doc.body || doc.documentElement).appendChild(rootEl); };
      if (doc.addEventListener) { doc.addEventListener('DOMContentLoaded', attach, false); } else { win.setTimeout(attach, 0); }
    }
    this.reduce = opts.reducedMotion === true || (opts.reducedMotion === 'auto' && !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches));
    toggle(rootEl, 'cpx-reduce', this.reduce);
    this.size();
  }
  View.prototype.size = function () {
    var w = this.win.innerWidth || this.doc.documentElement.clientWidth || 1280;
    var h = this.win.innerHeight || this.doc.documentElement.clientHeight || 720;
    var narrow = w < 700 || w / h < 0.8;
    var base = narrow ? Math.min(w / 40, h / 60) : Math.min(w / 100, h * 1.7778 / 100);
    base = Math.round(clamp(base, 8, 40) * 10) / 10;
    var changed = base !== this.base || narrow !== this.narrow;
    this.base = base; this.narrow = narrow; this.w = w; this.h = h;
    this.root.style.fontSize = base + 'px';
    toggle(this.root, 'cpx-narrow', narrow);
    return changed;
  };
  View.prototype.say = function (s) { this.live.innerHTML = ''; this.live.appendChild(this.doc.createTextNode(s)); };
  View.prototype.remove = function (el, how, transform) {
    if (!el || !el.parentNode) { return; }
    if (this.reduce || !how) { el.parentNode.removeChild(el); return; }
    if (transform) { el.style.webkitTransform = transform; el.style.transform = transform; }
    addClass(el, how);
    this.win.setTimeout(function () { if (el.parentNode) { el.parentNode.removeChild(el); } }, 460);
  };
  View.prototype.legendHTML = function (W, fam) {
    var out = [];
    for (var i = 0; i < W.legend.length; i++) { out.push(glyph(W.map.family || fam, W.legend[i].label) + ' ' + esc(W.legend[i].verb)); }
    return out.join(' · ');
  };
  View.prototype.buildCard = function (kind, W, ctx) {
    var d = this.doc, el = d.createElement('div'), h = '', c, cell = Math.max(3, Math.round(this.base * 0.3646));
    if (kind === 'flash') {
      c = W.flash;
      if (!c) { return null; }
      el.className = 'cpx-card cpx-flash cpx-enter';
      h += '<div class="cpx-artcol">' + (ART[c.art] ? ART[c.art]() : '');
      if (c.art === 'xbox') {
        h += '<div class="cpx-hand cpx-artnote">' + esc(c.notes[0]) + '</div>' + DOWN_ARROW + '<div class="cpx-pill">' + esc(c.pill) + '</div><div class="cpx-hand cpx-artnote">' + esc(c.notes[1]) + '</div>';
      } else {
        for (var i = 0; c.notes && i < c.notes.length; i++) { h += '<div class="cpx-hand cpx-artnote">' + esc(c.notes[i]) + '</div>'; }
      }
      h += '</div><div class="cpx-textcol"><div class="cpx-hand cpx-eyebrow">' + esc(c.eyebrow) + '</div>' +
        '<div class="cpx-title" role="heading" aria-level="2">' + esc(c.title) + '</div>' +
        '<div class="cpx-body">' + rich(c.body, c.bold) + '</div>' +
        (c.art === 'deck' || c.art === 'quest' ? '' : '<div class="cpx-hand cpx-legend">' + this.legendHTML(W) + '</div>') +
        '<div class="cpx-bar"><i></i></div></div>';
      el.innerHTML = h;
      this.say(c.eyebrow + ' ' + c.title + ' ' + c.body);
    } else if (kind === 'pointer') {
      c = W.pointer;
      el.className = 'cpx-card cpx-pointer cpx-enter';
      el.innerHTML = '<div class="cpx-textcol"><div class="cpx-hand cpx-eyebrow">' + esc(c.eyebrow) + '</div>' +
        '<div class="cpx-title" role="heading" aria-level="2">' + esc(c.title) + '</div>' +
        '<div class="cpx-body">' + esc(c.body) + '</div>' +
        '<div class="cpx-hand cpx-legend">' + esc(c.legend) + '</div>' +
        '<button type="button" class="cpx-btn" data-cpx="dismiss">Play here</button>' +
        '<div class="cpx-bar"><i></i></div></div>' +
        '<div class="cpx-qrbox"><div class="cpx-qrpad"></div><div class="cpx-hand cpx-qrnote">' + esc(c.qrNote) + '</div>' +
        '<div class="cpx-url">' + esc(shortUrl(ctx.url)) + '</div></div>';
      this.say(c.title + ' ' + c.body);
    } else if (kind === 'nogo') {
      c = W.nogo;
      el.className = 'cpx-nogo';
      el.innerHTML = '<div class="cpx-card"><div class="cpx-hand cpx-eyebrow">' + esc(c.eyebrow) + '</div>' +
        '<div class="cpx-title" role="heading" aria-level="2">' + esc(c.title) + '</div>' +
        '<div class="cpx-body">' + esc(c.body) + '</div>' +
        '<div class="cpx-qrbox"><div class="cpx-qrpad"></div><div class="cpx-hand cpx-qrnote">' + esc(c.qrNote) + '</div>' +
        '<div class="cpx-url">' + esc(shortUrl(ctx.url)) + '</div></div></div>';
      this.say(c.eyebrow + ' ' + c.title);
    }
    var pads = el.getElementsByTagName('div');
    for (var k = 0; k < pads.length; k++) {
      if (pads[k].className === 'cpx-qrpad') { var q = qrElement(d, ctx.url, cell); if (q) { pads[k].appendChild(q); } }
    }
    return el;
  };
  View.prototype.buildChip = function (kind, W, fam) {
    var el = this.doc.createElement('div'), icon, text;
    el.className = 'cpx-chip cpx-enter';
    el.setAttribute('role', 'status');
    if (kind === 'in') { icon = padIcon('ok'); text = W.chip['in']; } else if (kind === 'pointer') { icon = CURSOR; text = W.chip.pointer; } else if (kind === 'deck') { icon = padIcon('dot'); text = W.chip.deck; } else { icon = padIcon(this.p.lane === 'reserved' ? 'dot' : 'x'); text = W.chip.wait; }
    el.innerHTML = icon + '<span class="cpx-hand cpx-chip-text">' + esc(text) + '</span>';
    el.setAttribute('data-cpx', kind === 'in' ? '' : 'replay');
    if (kind !== 'in') { el.setAttribute('title', 'Show me again'); }
    return el;
  };
  View.prototype.buildHero = function (W) {
    var el = this.doc.createElement('div');
    el.className = 'cpx-hero cpx-enter';
    el.innerHTML = '<div class="cpx-hero-card"><div class="cpx-hero-title">' + esc(W.hero.title) + '</div>' +
      '<div class="cpx-hand cpx-hero-line">' + this.legendHTML(W) + '</div>' +
      (W.hero.sub ? '<div class="cpx-hero-sub">' + esc(W.hero.sub) + '</div>' : '') + '</div>' +
      sparkle(-3.5, -2.6, HONEY, 3.6, 10, 0) + sparkle(47.5, -1.6, MINT, 2.9, -15, 0.2) + sparkle(-2.4, 14.5, PINK, 2.6, 20, 0.35) +
      sparkle(49, 13.5, HONEY, 3.3, 5, 0.1) + sparkle(23, -4.6, MINT, 2.1, 30, 0.45) + sparkle(27, 19.5, HONEY, 2.3, -20, 0.25);
    this.say(W.hero.title + ' ' + W.legendText);
    return el;
  };
  View.prototype.fitHero = function () {
    var divs = this.heroEl ? this.heroEl.getElementsByTagName('div') : [], t = null;
    for (var i = 0; i < divs.length; i++) { if (divs[i].className === 'cpx-hero-title') { t = divs[i]; } }
    if (!t) { return; }
    var size = this.narrow ? 5.6 : 8.75, k = 1;
    t.style.fontSize = '';
    for (var n = 0; n < 10 && t.scrollWidth > t.clientWidth + 1; n++) { k *= 0.88; t.style.fontSize = (Math.round(size * k * 100) / 100) + 'em'; }
  };
  View.prototype.drawArrow = function (W) {
    if (this.arrowEl && this.arrowEl.parentNode) { this.arrowEl.parentNode.removeChild(this.arrowEl); }
    this.arrowEl = null;
    if (!this.cardEl || !W.flash || !W.flash.arrow || this.narrow) { return; }
    var r = this.cardEl.getBoundingClientRect(), b = this.base, w = this.w;
    var x0 = r.right - b * 0.6, y0 = r.top + b * 0.9, x1 = w - b * 5.4, y1 = b * 0.55;
    if (x1 - x0 < b * 3 || y0 - y1 < b * 3) { return; }
    var mx = x0 + (x1 - x0) * 0.42, my = y0 - (y0 - y1) * 0.32;
    // The note sits near the top, left of the first point where the curve climbs to its bottom edge.
    var lblTop = y1 + b * 0.2, lblBottom = lblTop + b * 3.2, xs = x1;
    for (var q = 0; q <= 40; q++) {
      var tt = q / 40, cy = (1 - tt) * (1 - tt) * y0 + 2 * (1 - tt) * tt * my + tt * tt * (y1 + b * 1.1);
      var cx = (1 - tt) * (1 - tt) * x0 + 2 * (1 - tt) * tt * mx + tt * tt * x1;
      if (cy <= lblBottom + b * 0.6) { xs = cx; break; }
    }
    var lblRight = w - xs + b * 0.9;
    var el = this.doc.createElement('div');
    el.className = 'cpx-arrow cpx-enter';
    el.innerHTML = '<svg aria-hidden="true" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M' + x0 + ' ' + y0 + ' Q ' + mx + ' ' + my + ' ' + x1 + ' ' + (y1 + b * 1.1) + '" fill="none" stroke="' + INK + '" stroke-width="' + (b * 0.26) + '" stroke-dasharray="' + (b * 0.73) + ' ' + (b * 0.62) + '" stroke-linecap="round"/>' +
      '<polygon points="' + x1 + ',' + y1 + ' ' + (x1 - b * 0.75) + ',' + (y1 + b * 1.45) + ' ' + (x1 + b * 0.75) + ',' + (y1 + b * 1.4) + '" fill="' + INK + '"/></svg>' +
      '<div class="cpx-hand cpx-arrow-label" style="right:' + Math.round(lblRight) + 'px;top:' + Math.round(lblTop) + 'px">' + esc(W.flash.arrow) + '</div>';
    this.root.appendChild(el);
    this.arrowEl = el;
  };
  // Key parts are compared as the strings join() makes of them: null and undefined become ''.
  function kp(x) { return x === null || x === undefined ? '' : String(x); }
  View.prototype.render = function (v, W, fam, ctx, force) {
    var key = [v.card, v.chip, v.hero ? 1 : 0, v.reason, fam || '', W.chip[v.chip] || '', this.base, this.narrow ? 1 : 0].join('|');
    if (key !== this.key || force || this.chipDirty) {
      var old = this.key.split('|');
      this.key = key;
      var cardChanged = force || old[0] !== kp(v.card) || old[6] !== kp(this.base) || old[7] !== (this.narrow ? '1' : '0');
      var chipChanged = force || this.chipDirty || old[1] !== kp(v.chip) || old[5] !== (W.chip[v.chip] || '') || cardChanged;
      this.chipDirty = false;
      var heroChanged = force || old[2] !== (v.hero ? '1' : '0') || old[4] !== (fam || '') || cardChanged;
      if (cardChanged) {
        var leaving = this.cardEl, toChip = !v.card && v.chip && leaving;
        var tf = '';
        if (toChip && leaving.getBoundingClientRect) {
          var r = leaving.getBoundingClientRect();
          var cx = this.w - this.base * 3.1, cy = this.base * 2.9;
          tf = 'translate(' + Math.round(cx - r.right) + 'px,' + Math.round(cy - r.top) + 'px) scale(.12)';
          leaving.style.webkitTransformOrigin = '100% 0'; leaving.style.transformOrigin = '100% 0';
        }
        this.remove(leaving, toChip ? 'cpx-leave' : 'cpx-fade', tf);
        this.cardEl = null;
        if (this.arrowEl) { this.remove(this.arrowEl, 'cpx-fade'); this.arrowEl = null; }
        if (v.card) {
          this.cardEl = this.buildCard(v.card, W, ctx);
          if (this.cardEl) { this.root.appendChild(this.cardEl); if (v.card === 'flash') { this.drawArrow(W); } }
        }
      }
      if (chipChanged) {
        this.remove(this.chipEl, 'cpx-fade');
        this.chipEl = null;
        if (v.chip && v.card !== 'nogo' && !this.noChip) { this.chipEl = this.buildChip(v.chip, W, fam); this.root.appendChild(this.chipEl); }
      }
      if (heroChanged) {
        if (this.heroEl) { this.remove(this.heroEl, 'cpx-fade'); this.heroEl = null; }
        if (v.hero) { this.heroEl = this.buildHero(W); this.root.appendChild(this.heroEl); this.fitHero(); }
      }
    }
    if (this.cardEl && v.card !== 'nogo') {
      var bars = this.cardEl.getElementsByTagName('i');
      if (bars.length) { bars[0].style.width = Math.round(v.bar * 1000) / 10 + '%'; }
    }
  };
  View.prototype.nudge = function () {
    var el = this.chipEl;
    if (!el || this.reduce) { return; }
    delClass(el, 'cpx-enter'); delClass(el, 'cpx-nudge');
    void el.offsetWidth;
    addClass(el, 'cpx-nudge');
  };
  View.prototype.destroy = function () { if (this.root.parentNode) { this.root.parentNode.removeChild(this.root); } };

  // ------------------------------------------------------------------------------------------ start
  var DEFAULTS = {
    url: null, place: 'the block', roles: null, words: null, timing: null, theme: null,
    oncePerTab: true, storageKey: 'cpx_seen', poll: true, autoTitle: true, backGuard: 'auto',
    container: null, zIndex: 2147483000, reducedMotion: 'auto', ua: null, env: null, window: null
  };

  function padAccessOf(nav) {
    if (!nav || typeof nav.getGamepads !== 'function') {
      return nav && typeof nav.webkitGetGamepads === 'function' ? 'ok' : 'none';
    }
    try { nav.getGamepads(); return 'ok'; } catch (e) { return 'refused'; }
  }
  function getPads(nav) {
    if (nav.getGamepads) { return nav.getGamepads(); }
    if (nav.webkitGetGamepads) { return nav.webkitGetGamepads(); }
    return null;
  }
  function fontAvailable(doc, fam) {
    try {
      var c = doc.createElement('canvas'), x = c.getContext && c.getContext('2d');
      if (!x) { return false; }
      var s = 'mmmmmmmmmmlliWWwi 0123', a, b;
      x.font = '40px monospace'; a = x.measureText(s).width;
      x.font = '40px ' + fam + ',monospace'; b = x.measureText(s).width;
      return a !== b;
    } catch (e) { return false; }
  }

  function start(o) {
    var opts = extend({}, DEFAULTS, o);
    var win = opts.window || root, doc = win.document, nav = win.navigator || {};
    var scr = win.screen || {};
    var env = extend({
      touchPoints: nav.maxTouchPoints || nav.msMaxTouchPoints || (('ontouchstart' in win) ? 1 : 0),
      screenW: scr.width, screenH: scr.height, padAccess: padAccessOf(nav)
    }, opts.env);
    var platform = detect(opts.ua !== null && opts.ua !== undefined ? opts.ua : nav.userAgent, env);
    var url = opts.url || String(win.location && win.location.href || '').split('#')[0];
    var store = null, seen = false;
    try { store = win.sessionStorage; seen = !!(store && store.getItem(opts.storageKey)); } catch (e) { store = null; }
    var flow = new Flow(platform, { seen: opts.oncePerTab && seen, timing: opts.timing });
    var view = new View(win, doc, opts, platform);
    var st = newScan(), inHand = -1, pointerSeen = false, backArmed = false, backCount = 0, stopped = false, errors = 0, lastErr = null;
    var listeners = {}, wordsFor = {}, lastSig = '';
    var raf = win.requestAnimationFrame || win.webkitRequestAnimationFrame || function (f) { return win.setTimeout(function () { f(); }, 16); };

    function emit(name, a) { var l = listeners[name] || []; for (var i = 0; i < l.length; i++) { try { l[i](a); } catch (e) { if (win.console) { win.console.error(e); } } } }
    function fam() { return flow.family || platform.family || null; }
    function W() { var f = fam() || '-'; if (!wordsFor[f]) { wordsFor[f] = words(platform, fam(), opts); } return wordsFor[f]; }

    flow.on('seen', function () { try { if (store && opts.oncePerTab) { store.setItem(opts.storageKey, '1'); } } catch (e) {} });
    flow.on('padin', function (info) { emit('padin', info); });
    flow.on('padout', function () { emit('padout'); });

    function changed() {
      var v = flow.view();
      var sig = [v.card, v.chip, v.hero ? 1 : 0, flow.pad, fam() || ''].join('|');
      if (sig !== lastSig) { lastSig = sig; emit('change', api); }
    }

    function frame() {
      if (stopped) { return; }
      var t = nowMs();
      try {
        if (opts.poll && platform.padAccess === 'ok' && !flow.nogo) {
          var r = scan(st, getPads(nav), t);
          if (r.pressed && flow.pad !== 'in') {
            inHand = r.pad.index;
            flow.padIn(t, { family: platform.family || family(r.pad.id), id: r.pad.id, mapping: r.pad.mapping, index: r.pad.index });
          }
          if (flow.pad === 'in' && idxOf(r.gone, inHand) >= 0) { flow.padOut(t); }
        }
        flow.tick(t);
        view.render(flow.view(), W(), fam(), { url: url });
        changed();
        errors = 0;
      } catch (e) {
        // v24's rule: one stumble is let pass; three frames running and the prompt steps aside.
        errors++; lastErr = String(e && e.message || e);
        if (errors >= 3) { stopped = true; view.destroy(); if (win.console) { win.console.warn('controller-prompt stopped: ' + lastErr); } return; }
      }
      raf(frame);
    }

    function on(target, type, fn, capture) { if (target && target.addEventListener) { target.addEventListener(type, fn, !!capture); } }
    function off(target, type, fn, capture) { if (target && target.removeEventListener) { target.removeEventListener(type, fn, !!capture); } }

    // Back guard: on consoles and TVs one stray Back (the Switch's B, Edge's B in browsing mode, a TV
    // remote's Back) leaves the game. Keep one history entry so the first Back stays in the game.
    var guardOn = opts.backGuard === true || (opts.backGuard === 'auto' && platform.backGuard);
    function arm() {
      if (!guardOn || backArmed || !win.history || !win.history.pushState) { return; }
      try { win.history.pushState({ cpx: 1 }, doc.title, win.location.href); backArmed = true; } catch (e) {}
    }
    function onPop(e) {
      if (!backArmed) { return; }
      if (e && e.state && e.state.cpx) { return; }
      backCount++;
      view.nudge();
      emit('back', backCount);
      try { win.history.pushState({ cpx: 1 }, doc.title, win.location.href); } catch (er) { backArmed = false; }
    }
    function activation() { arm(); }
    function onMove(e) { if (flow.pad !== 'in' && (!e.pointerType || e.pointerType === 'mouse')) { pointerSeen = true; } }
    function onClick(e) {
      var t = e.target, act = null;
      while (t && t !== view.root && !act) { act = t.getAttribute ? t.getAttribute('data-cpx') : null; t = t.parentNode; }
      if (act === 'replay') { flow.replay(nowMs()); } else if (act === 'dismiss') { flow.dismiss(); }
    }
    // A pointer resting on the card holds its countdown (a QR needs time); leaving lets it run on.
    function inCard(n) { while (n) { if (n === view.cardEl) { return true; } n = n.parentNode; } return false; }
    function onEnter(e) { if (view.cardEl && inCard(e.target)) { flow.hold(true, nowMs()); } }
    function onLeave(e) { if (view.cardEl && inCard(e.target) && !inCard(e.relatedTarget)) { flow.hold(false, nowMs()); } }
    function onResize() { if (view.size()) { view.render(flow.view(), W(), fam(), { url: url }, true); } }
    var types = ['keydown', 'mousedown', 'touchstart', 'pointerdown'];
    for (var i = 0; i < types.length; i++) { on(win, types[i], activation, true); }
    on(win, 'popstate', onPop);
    on(win, 'mousemove', onMove, true);
    on(view.root, 'click', onClick);
    on(view.root, 'mouseover', onEnter);
    on(view.root, 'mouseout', onLeave);
    on(win, 'resize', onResize);
    on(win, 'orientationchange', onResize);

    // TVs and consoles draw only the fonts they carry; if Caveat never arrives, the hand lettering goes
    // to the sans in italic rather than whatever "cursive" means on that set (draft: TV fonts).
    if (platform.kind === 'tv' || platform.kind === 'console') {
      var fontCheck = function () { toggle(view.root, 'cpx-nohand', !fontAvailable(doc, 'Caveat')); };
      win.setTimeout(fontCheck, 1200); win.setTimeout(fontCheck, 5000);
    }

    var api = {
      version: VERSION,
      platform: platform,
      lane: platform.lane,
      titleReady: function () { flow.titleReady(nowMs()); return api; },
      padIn: function (info) {
        info = info || {};
        if (!info.family) { info.family = platform.family || family(info.id); }
        flow.padIn(nowMs(), info); return api;
      },
      padOut: function () { flow.padOut(nowMs()); return api; },
      padActivity: function (held) { st.lastEvent = nowMs(); st.held = !!held; return api; },
      cantDraw: function (reason) { flow.cantDraw(nowMs(), reason); return api; },
      show: function (name) { flow.show(name, nowMs()); view.render(flow.view(), W(), fam(), { url: url }, true); return api; },
      replay: function () { flow.replay(nowMs()); return api; },
      dismiss: function () { flow.dismiss(); return api; },
      // A game whose own HUD sits in the chip's corner during play turns the chip off once play starts.
      chipOff: function (on) { view.noChip = !!on; view.chipDirty = true; return api; },
      isEcho: function () { return st.lastEvent > -1e8 && isEcho(st, nowMs()); },
      view: function () { return flow.view(); },
      family: fam,
      map: function () { return mapFor(platform.id, fam() || 'xbox'); },
      words: function () { return W(); },
      glyph: function (role) { var M = mapFor(platform.id, fam() || 'xbox'); var b = M[role || 'jump']; return b ? glyph(M.family, b.label) : ''; },
      legendHTML: function () { return view.legendHTML(W()); },
      plaqueLine: function () {
        var v = flow.view(), w = W();
        if (v.card === 'nogo') { return ''; }
        if (flow.pad === 'in') { return w.plaque['in']; }
        if (platform.lane === 'pointer') { return w.plaque.pointer; }
        if (platform.lane === 'handover' || platform.lane === 'reserved') { return w.plaque.wait; }
        return '';
      },
      howto: function () { return W().howto.slice(0); },
      touchUi: function () {
        if (flow.pad === 'in' || platform.lane === 'nogo') { return 'none'; }
        if (platform.lane === 'pointer') { return 'pointer'; }
        if (platform.id === 'switch' || platform.id === 'switch2') { return platform.touch ? 'touch' : 'none'; }
        if (platform.kind === 'console' || platform.kind === 'tv') { return 'none'; }
        return platform.touch ? 'touch' : 'auto';
      },
      report: function () {
        var M = mapFor(platform.id, fam() || 'xbox'), res = [];
        for (var k = 0; k < M.reserved.length; k++) { res.push(M.reserved[k].label); }
        var pad = null;
        for (var key in st.pads) { if (has(st.pads, key) && +key === inHand) { pad = { index: inHand, id: st.pads[key].id, mapping: st.pads[key].mapping }; } }
        return {
          version: VERSION, device: platform.name, id: platform.id, kind: platform.kind, lane: platform.lane,
          padAccess: platform.padAccess, map: M.name, family: M.family,
          buttons: { jump: M.jump.label, act: M.act.label, menu: M.menu.label }, reserved: res,
          pad: flow.pad, padInfo: pad, pointerSeen: pointerSeen, bigScreen: platform.bigScreen, touchUi: api.touchUi(),
          back: { guard: guardOn, armed: backArmed, presses: backCount }, repeatLoad: flow.repeat,
          state: flow.view(), error: lastErr, ua: platform.ua
        };
      },
      on: function (name, fn) { (listeners[name] = listeners[name] || []).push(fn); return api; },
      destroy: function () {
        stopped = true;
        for (var j = 0; j < types.length; j++) { off(win, types[j], activation, true); }
        off(win, 'popstate', onPop); off(win, 'mousemove', onMove, true); off(win, 'resize', onResize); off(win, 'orientationchange', onResize);
        view.destroy();
      }
    };

    if (opts.autoTitle) { flow.titleReady(nowMs()); }
    view.render(flow.view(), W(), fam(), { url: url }, true);
    raf(frame);
    return api;
  }

  return {
    version: VERSION,
    start: start,
    detect: detect,
    family: family,
    qr: qr,
    glyph: glyph,
    _: { mapFor: mapFor, newScan: newScan, scan: scan, isEcho: isEcho, words: words, flow: function (p, o) { return new Flow(p, o); }, css: css, LABELS: LABELS }
  };
}));
