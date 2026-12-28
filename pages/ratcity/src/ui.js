/* ============================================================================
   RAT CITY — src/ui.js
   DOM layer. The road at the bottom of the screen is the interface: who's coming
   tonight, one button, four numbers. News hangs off the top bar for a second and a
   half. Lessons are painted on the pavement, once. Title, pause and score are the
   deli's gate, down.
   Text lives in DOM because text in DOM is crisp, cheap, and accessible.
   ========================================================================== */

const UI = (() => {
  const C = CONFIG, SLAT = i => 34 + 48 * i;            // the gate's lines; everything printed on it keeps to them
  const $ = id => document.getElementById(id);
  let els = {}, alertQueue = [], alertT = 0, scoreShown = 0, scoreTarget = 0, scoreTick = 0, scoreStep = 0.1, tallyStep = 0;
  let lastPreview = '', teachT = 0, lessons = [], said = {}, thiefTold = 0, tugging = false, radialSlot = null, last = {}, bestScore = 0, onAction = null;

  function init(hooks) {
    onAction = hooks.onAction;
    ['hud-top', 'hud-bottom', 'n-night', 'n-truck', 'track', 'infest-fill', 'infest-label', 'infest-boxes', 'alert', 'teach', 'names', 'boss', 'boss-slices', 'day-panel', 'preview-rats', 'preview-text', 'btn-nightfall',
     'n-bags', 'n-binned', 'n-tokens', 'n-score', 'c-bags', 'c-binned', 'c-tokens', 'c-score', 'btn-pause', 'radial', 'ripples', 'flash', 'overlay', 'stage'].forEach(id => els[id] = $(id));
    els['btn-nightfall'].addEventListener('pointerdown', e => { e.preventDefault(); hooks.onNightfall(); });
    els['btn-pause'].addEventListener('pointerdown', e => { e.preventDefault(); hooks.onPause(); });
    let t = ''; for (let n = 1; n <= 10; n++) t += '<i></i>'; els.track.innerHTML = t;
    t = ''; for (let n = 0; n < STRIKES; n++) t += '<i></i>'; els['infest-boxes'].insertAdjacentHTML('afterbegin', t);
  }
  const STRIKES = Math.ceil(C.INFEST.storm / C.INFEST.perBag);                              // bags you can lose before it's over
  const write = (id, v) => { if (last[id] !== v) { last[id] = v; els[id].textContent = v; return true; } return false; };
  const cls = (id, v) => { if (last['.' + id] !== v) { last['.' + id] = v; els[id].className = v; } };
  function bump(id) { const e = els[id]; e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); }

  // -------------------------------------------------------------- the gate ---
  let coverT = 0;
  const gate = (kind, html, after) => { clearTimeout(coverT); els.overlay.className = 'show ' + kind; els.overlay.innerHTML = html; coverT = setTimeout(() => Render.cover(true), after || 0); };
  const slat = (i, a, b, extra) => `<div class="slat${extra ? ' ' + extra : ''}" style="top:${SLAT(i)}px"><span>${a}</span>${b === undefined ? '' : `<b>${b}</b>`}</div>`;
  function showLoading(why) { els.overlay.className = 'show loading' + (why ? ' stuck' : ''); els.overlay.innerHTML = `<div class="road"></div><div class="go">${why || 'Loading'}</div>`; }
  function showTitle() {
    const box = id => { const m = Art.info(id); return `width:${m.w}px;height:${m.h}px`; };
    gate('title', `<div class="gate"><h1 class="sr">Rat City</h1><div class="by">Made in Brooklyn Games</div><div class="t-rat"></div><div class="t-city"></div><div class="say">${COPY.title}</div>
      <div class="t-cat" style="${box('ui_title_cat')}"></div><div class="t-bag" style="${box('ui_title_bag')}"></div></div><div class="road"></div><div class="go">Tap to start</div>`);
  }
  // up it goes; the street is behind it
  function lift() { clearTimeout(coverT); Render.cover(false); els.overlay.classList.add('leave'); setTimeout(() => { if (/leave/.test(els.overlay.className)) hideOverlay(); }, 640); }
  const leaveTitle = lift;
  function hideOverlay() { clearTimeout(coverT); Render.cover(false); els.overlay.className = ''; els.overlay.innerHTML = ''; }
  function showPause(muted) {
    gate('pause' + (dark() ? ' night' : ''), `<div class="gate"><h2 style="top:${SLAT(5) + 1}px">Paused</h2>
      <button class="slat" data-act="mute" style="top:${SLAT(8)}px"><span>Sound</span><b>${muted ? 'off' : 'on'}</b></button><button class="slat" data-act="restart" style="top:${SLAT(10)}px">Start over</button></div>
      <div class="road"></div><button class="go" data-act="resume">Resume</button>`, 170);
  }
  function showScore(g) {
    const win = g.result === 'victory', best = g.score > bestScore && g.score > 0, bin = Sim.binned(g); bestScore = Math.max(bestScore, g.score); Audio.sfx.gate(true);
    els.flash.className = ''; cls('alert', ''); alertQueue = []; alertT = 0; cls('teach', ''); closeRadial();
    const epi = !win ? (bin > 0 ? COPY.epiStormBin : COPY.epiStorm) : (g.lostTotal === 0 && bin === 0) ? COPY.epiPerfect : bin > 0 ? COPY.epiBin(bin) : g.score >= 30 ? COPY.epiRich : COPY.epiWin;
    gate('score' + (win ? '' : ' night'), `<div class="gate">${slat(0, win ? 'Night 10' : `Rat storm, night ${g.night}`)}
      <h2 class="${win ? '' : 'sr'}" style="top:${SLAT(1) + 2}px;font-size:66px;line-height:71px">${win ? COPY.victory.join(' <br>') : COPY.loss}</h2>${win ? '' : `<div class="lost" style="top:${SLAT(1) + 5}px"></div>`}
      <div class="num" style="top:${SLAT(4)}px"><b>${g.score}</b><span>bags<br>banked</span></div>
      ${slat(6, epi)}<div class="week" style="top:${SLAT(7)}px">${week(g)}</div>
      ${slat(8, best ? 'New best' : 'Best', bestScore)}${slat(9, 'Tokens', g.tokensGrabbed + '/' + g.tokensTotal)}${slat(10, COPY.tokens, undefined, 'small')}
      <div class="${win ? 'sit' : 'climb'}"></div>${win ? '<div class="sit bag"></div>' : ''}</div><div class="road"></div><button class="go" data-act="restart">${COPY.restart}</button>`, 440);
  }
  // ten nights at a glance: clean, bled, stormed, never reached
  function week(g) { let h = ''; for (let n = 1; n <= 10; n++) { const lost = g.stats.nightLost[n], storm = g.result === 'storm' && n === g.night; h += `<i class="${storm ? 'storm' : lost === undefined ? 'none' : lost ? 'bled' : 'clean'}">${!storm && lost ? lost : ''}</i>`; } return h; }

  // --------------------------------------------------------------- radial ---
  function openRadial(g, slot) {
    radialSlot = slot; els.stage.classList.add('menu');
    const opts = Sim.slotOptions(g, slot), p = Render.project(slot.x, 0.3, slot.z), r = els.radial, n = opts.length, T = slot.tower, W = C.VIEW.W;
    r.className = ''; r.innerHTML = ''; r.style.left = p.sx + 'px'; r.style.top = p.sy + 'px';
    // fan above the slot; near an edge it leans inward so nothing leaves the stage
    const edge = p.sx < 90 ? 1 : p.sx > W - 90 ? -1 : 0, R = edge ? 104 : 90;
    let angles = n === 1 ? [-90] : n === 2 ? (edge ? [-88, -36] : [-126, -54]) : (edge ? [-94, -44, 6] : [-157, -90, -23]); if (edge < 0) angles = angles.map(a => -180 - a).reverse();
    const over = Math.max(0, p.sx + Math.max(...angles.map(a => Math.cos(a * Math.PI / 180))) * R + 48 - W) - Math.max(0, 48 - p.sx - Math.min(...angles.map(a => Math.cos(a * Math.PI / 180))) * R);   // nothing off the edge
    opts.forEach((o, i) => {
      const a = angles[i] * Math.PI / 180, b = document.createElement('button'), up = o.action === 'upgrade', out = o.action === 'unload';
      const pic = o.action === 'place' ? o.type : up ? T.type + '2' : out ? 'out' : 'sell', nm = o.action === 'place' ? { cat: 'Cat', trap: 'Trap', bin: 'Bin' }[o.type] : up ? (o.maxed ? 'Maxed' : 'Upgrade') : out ? 'Take out' : 'Sell';
      b.setAttribute('data-ui', '1'); b.className = 'rbtn' + (o.ok ? '' : ' off') + (o.maxed ? ' maxed' : '');
      b.innerHTML = `<span class="pic ${pic}"></span><span class="rname">${nm}</span>` + (o.maxed ? '' : `<span class="rcost">${o.action === 'sell' ? '+' + o.refund : out ? o.count : o.cost}</span>`);
      b.style.left = Math.cos(a) * R - over + 'px'; b.style.top = Math.sin(a) * R + 'px';
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        if (!o.ok || o.maxed) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); Audio.sfx.denied(); return; }
        onAction(o.action, slot.id, o.type); if (out && slot.tower && slot.tower.bags > 0) openRadial(g, slot); else closeRadial();
      });
      r.appendChild(b);
    });
    const lbl = document.createElement('div'); lbl.className = 'rlabel'; lbl.textContent = T ? T.name || { trap: 'Snap trap', bin: 'Bin' }[T.type] : slot.label[0].toUpperCase() + slot.label.slice(1); r.appendChild(lbl);
    // draw the reach on the pavement: what a cat here covers, or what this one does now
    if (Render.reach) Render.reach(slot, T ? (T.type === 'cat' ? T.radius : T.type === 'trap' ? C.TOWERS.trap.radius : 0) : C.TOWERS.cat.radius, T && T.type === 'cat' && T.level === 1 ? C.TOWERS.cat.l2Radius : 0);
  }
  function closeRadial() { radialSlot = null; els.stage.classList.remove('menu'); els.radial.className = 'hidden'; els.radial.innerHTML = ''; if (Render.reach) Render.reach(null); }
  const isRadialOpen = () => !!radialSlot;

  // ----------------------------------------------------------- news, lessons ---
  function alert(text, kind) { alertQueue.push({ text, cls: kind || '' }); while (alertQueue.length > 2) { const i = alertQueue.findIndex(a => a.cls !== 'boss' && a.cls !== 'bank'); if (i < 0) break; alertQueue.splice(i, 1); } }
  function ripple(sx, sy) { const d = document.createElement('div'); d.className = 'ripple'; d.style.left = sx + 'px'; d.style.top = sy + 'px'; els.ripples.appendChild(d); setTimeout(() => d.remove(), 170); }
  function flash(kind, ms) { els.flash.className = kind; if (ms) setTimeout(() => { if (els.flash.className === kind) els.flash.className = ''; }, ms); }
  // One lesson at a time. `once` says it a single time per run; `wait` lets it stand in line behind the one showing.
  const once = key => { if (said[key]) return false; said[key] = true; return true; };
  const lesson = (text, delay, still) => lessons.push({ text, delay: delay || 0, still });
  function teach(text, sx, sy, hold, loud) {
    const t = els.teach, here = sx !== undefined; t.textContent = text; cls('teach', 'show' + (here ? ' at' : dark() ? ' low' : '') + (loud ? ' loud' : '')); t.style.left = here ? sx + 'px' : ''; t.style.top = here ? sy - 58 + 'px' : ''; teachT = hold || 2.6;
  }
  const dark = () => Stage.L.fall > 330;                    // has the shadow passed the middle of the block?
  function syncNames(g) {
    const cats = g.phase === 'day' ? g.slots.filter(s => s.tower && s.tower.name) : [], key = cats.map(s => s.id + s.tower.name + s.tower.level).join(); if (key === last.names) return; last.names = key;
    els.names.innerHTML = cats.map(s => { const p = Render.project(s.x, 0, s.z), W = C.VIEW.W, d = s.tower.level === 2 ? 62 : 46; return `<div style="${p.sx < W / 2 ? `left:${p.sx + d}px` : `right:${W - p.sx + d}px`};top:${p.sy - 15}px">${s.tower.name}</div>`; }).join('');
  }
  function syncBoss(g) {
    const b = g.phase === 'night' && g.boss && g.boss.alive ? g.rats.find(r => r.type === 'boss') : null; if (b && last.king !== b.id) { last.king = b.id; last.kingOut = false; }
    if (b && !last.kingOut) last.kingOut = Render.project(b.x, 0, b.z).sy > 296;               // his face first, his health bar second
    cls('boss', b && last.kingOut ? (b.enraged ? 'rage' : '') : 'hidden'); if (!b) return;
    const n = Math.ceil(b.hp / b.maxHp * 8 - 1e-6); if (n !== last.slices) { last.slices = n; let s = ''; for (let i = 0; i < 8; i++) s += `<i class="${i < n ? '' : 'eaten'}"></i>`; els['boss-slices'].innerHTML = s; }   // his health is his dinner
  }

  function handleEvent(ev, g) {
    switch (ev.type) {
      case 'run':
        if (/score/.test(els.overlay.className)) lift(); else if (!/leave/.test(els.overlay.className)) hideOverlay(); closeRadial();
        scoreShown = 0; scoreTarget = 0; lastPreview = ''; lessons = []; said = {}; thiefTold = 0; tugging = false; alertQueue = []; last.tg = 0; last.king = 0; els.flash.className = ''; cls('teach', ''); teachT = 0; cls('alert', ''); alertT = 0; break;
      case 'day':
        if (ev.night === 1) lesson(COPY.teachPlace, 1.3, g => g.phase === 'day' && g.hand > 0);
        if (ev.night === C.TRUCK_NIGHTS[0]) lesson(COPY.teachTruck, 1.6, g => g.phase === 'day');
        if ((C.TRUCK_NIGHTS.includes(ev.night) || ev.night === 10) && Sim.binned(g) > 0 && once('eve')) lesson(COPY.teachEve, 1.0, g => g.phase === 'day' && Sim.binned(g) > 0);
        break;
      case 'unlock': if (ev.night > 1) alert(COPY.unlock[ev.what], 'good'); break;
      case 'placeBag': if (!g.hand && [COPY.teachPlace, COPY.teachDropFirst].includes(els.teach.textContent)) teachT = Math.min(teachT, 0.05); break;
      case 'nightfall': closeRadial(); lessons = []; teachT = 0; cls('teach', ''); if (ev.rattle) alert(COPY.cellar); if (ev.boss) alert(COPY.boss, 'boss'); break;
      case 'place': if ([COPY.teachHire, COPY.teachCat].includes(els.teach.textContent)) teachT = Math.min(teachT, 0.05); if (ev.tower === 'bin' && once('bin')) lesson(g.hand > 0 ? COPY.teachBinHand : COPY.teachBinPile, 0.5, g => g.phase === 'day'); break;
      case 'grab': {
        flash('theft', 150);
        if (ev.rat === 'boss') { if (C.RATS.boss.grip) { tugging = true; teach(COPY.teachTug, undefined, 0, 9, true); } }
        else if (!g.stats.recovers && thiefTold < 3 && g.night <= 4) { thiefTold++; teach(COPY.teachThief, undefined, 0, 2.6, true); }
        break; }
      case 'lunge': case 'recover': if (ev.rat === 'boss' ? !ev.left : els.teach.textContent === COPY.teachThief) { tugging = false; teachT = Math.min(teachT, 0.05); } break;
      case 'snap': if (g.night > 1 && Sim.canAfford(g, C.TOWERS.trap.rearmCost + 1) && teachT <= 0 && once('rearm')) teach(COPY.teachRearm, undefined, 0, 2.8); break;
      case 'sunup': alert(COPY.sunup); break;
      case 'escape': tugging = false; alert(ev.name ? COPY.theft(ev.name) : COPY.theftNoCat, 'theft'); break;
      case 'nearMiss': alert(COPY.nearMiss(ev.name), 'good'); break;
      case 'pileFull': if (once('full')) teach(COPY.pileFull); Audio.sfx.denied(); break;
      case 'stash': if (once('binNote')) alert(COPY.binNote); break;
      case 'marked': flash('theft', 300); break;
      case 'nightClear': alert(COPY.clear(ev.night, ev.lost), ev.lost ? 'theft' : 'good'); break;
      case 'bank': scoreTarget = ev.score; scoreStep = Math.max(0.035, C.TIMING.truckDur * 0.55 / Math.max(1, ev.amount)); scoreTick = 0.9; tallyStep = 0; if (ev.amount) alert(COPY.banked(ev.amount), 'bank'); else alert(COPY.truckEmpty); break;
      case 'tokenSpawn': if (teachT <= 0 && once('tap')) { const p = Render.project(ev.x, 0.3, ev.z); teach(COPY.teachTap, Math.max(50, Math.min(340, p.sx)), p.sy + 8, 1.8); } break;
      case 'tokenGrab': setTimeout(() => bump('c-tokens'), 380); break;
      case 'bossEnter': if (ev.returning) alert(COPY.bossBack, 'boss'); break;
      case 'bossEnrage': alert(COPY.bossMad, 'boss'); break;
      case 'bossDeath': alert(COPY.bossDown, 'good'); break;
      case 'storm': cls('day-panel', 'away'); closeRadial(); break;
      case 'over': setTimeout(() => showScore(g), ev.result === 'victory' ? 200 : 500); break;
    }
  }

  // ---------------------------------------------------------------- sync ---
  // tonight's rats, one by one. The yellow ones are only coming because of your trash.
  const ROW = 19;
  function previewHTML(pv) {
    const n = pv.size, own = pv.boss ? n : pv.extra, cap = pv.boss ? 14 : ROW * 2, shown = Math.min(n, cap); let s = pv.boss ? '<span class="rat boss"></span>' : '';
    const half = shown > ROW ? Math.ceil(shown / 2) : 0;   // too many for one row: two even ones, never a row and a straggler
    for (let i = 0; i < shown; i++) s += (half && i === half ? '<span class="br"></span>' : '') + `<span class="rat${i >= shown - own ? ' own' : ''}"></span>`; if (n > cap) s += `<span class="plus">+${n - cap}</span>`;
    return { rats: s, text: pv.boss ? `Pizza Rat tonight${n ? `, <span class="y">and ${n} for your trash</span>` : ''}` : `${n} rat${n !== 1 ? 's' : ''} tonight${own ? `, <span class="y">${own} for your trash</span>` : ''}` };
  }

  function sync(g, dt) {
    const night = g.night || 1; write('n-night', night); els.stage.classList.toggle('dark', dark()); els.stage.classList.toggle('teaching', teachT > 0);
    if (last.track !== night) { last.track = night; const kids = els.track.children || []; for (let i = 0; i < kids.length; i++) { const n = i + 1; kids[i].className = (C.TRUCK_NIGHTS.includes(n) ? 'stop' : n === 10 ? 'last' : '') + (n < night ? ' past' : n === night ? ' now' : ''); } }
    const ti = Sim.nextTruckIn(g); write('n-truck', night === 10 ? 'last night' : ti === 1 ? 'truck at dawn' : `truck in ${ti} nights`);
    const strikes = Math.min(STRIKES, Math.round(g.infestation / C.INFEST.perBag)); if (last.strikes !== strikes) { last.strikes = strikes; els['infest-fill'].style.width = strikes * 14.5 + 'px'; els['infest-boxes'].setAttribute('aria-label', `${strikes} of ${STRIKES} bags lost`); }
    const live = g.phase === 'day' || g.phase === 'night' || g.phase === 'dawn', brink = live && g.infestation + C.INFEST.perBag >= C.INFEST.storm; write('infest-label', brink ? 'One bag left' : g.marked ? 'Marked' : 'Infestation'); cls('hud-top', brink || g.marked ? 'bad' : '');
    if (brink && g.phase === 'night' && once('brink')) alert(COPY.brink, 'theft');
    const bags = Sim.liquidBags(g), was = last['n-bags']; if (write('n-bags', bags) && was !== undefined && bags > was) bump('c-bags');
    write('n-binned', Sim.binned(g)); cls('c-binned', 'cell' + (g.slots.some(s => s.tower && s.tower.type === 'bin') ? '' : ' none')); write('n-tokens', g.tokensTotal ? `${g.tokensGrabbed}/${g.tokensTotal}` : '0');
    // score ticks up digit by digit while the truck eats
    if (scoreShown < scoreTarget) { scoreTick -= dt; if (scoreTick <= 0) { scoreShown++; scoreTick = scoreStep; Audio.sfx.tally(tallyStep++); bump('c-score'); if (scoreShown === scoreTarget) Audio.sfx.tallyDone(); } }
    write('n-score', scoreShown);
    // day panel
    const day = g.phase === 'day'; cls('day-panel', day ? '' : 'away');
    if (day) {
      const held = g.hand + g.flying.filter(f => f.to === 'hand').length, drop = held > 0; write('btn-nightfall', drop ? (held > 1 ? `Drop your ${held} bags` : 'Drop your last bag') : 'Nightfall'); cls('btn-nightfall', drop ? 'drop' : '');
      const pv = Sim.preview(g), bare = g.night === 1 && !g.slots.some(s => s.tower);
      if (pv.extra > 0 && !g.hand && !g.flying.length && once('trash')) { lesson(COPY.teachTrash, 0.1, g => g.phase === 'day'); if (bare) lesson(COPY.teachHire, 0.1, g => g.phase === 'day' && !g.slots.some(s => s.tower)); }
      const html = previewHTML(pv), key = html.rats + html.text; if (key !== lastPreview) { lastPreview = key; els['preview-rats'].innerHTML = html.rats; els['preview-text'].innerHTML = html.text; }
    }
    syncNames(g); syncBoss(g);
    if (alertT > 0) { alertT -= dt; if (alertT <= 0) cls('alert', last['.alert'].replace('show ', '')); }
    else if (alertQueue.length) { const a = alertQueue.shift(); els.alert.textContent = a.text; cls('alert', 'show ' + a.cls); alertT = alertQueue.length ? 1.2 : 1.8; }
    if (tugging && !g.rats.some(r => r.type === 'boss' && r.state === 'drag')) { tugging = false; teachT = Math.min(teachT, 0.05); }
    if (teachT > 0) { teachT -= dt; if (teachT <= 0) cls('teach', ''); }
    else if (lessons.length) { const k = lessons[0]; k.delay -= dt; if (k.delay <= 0) { lessons.shift(); if (!k.still || k.still(g)) teach(k.text); } }
  }

  return { init, showLoading, showTitle, leaveTitle, showPause, showScore, hideOverlay, openRadial, closeRadial, isRadialOpen, alert, ripple, flash, teach, handleEvent, sync };
})();
