/* ---------- the bag: the ball in your hands, and the others, on the line-up ----------
   A chip under the pin map shows the ball you hold and its trick; a tap opens the rack (every ball, the ones still to
   earn with how), and a tap on one hands it to you. Keys and pads change ball without it: Q (Shift+Q back), a pad's top face button.
   This file only draws and listens; match.js decides what a pick does (the bowler's ball, the green, the line-up). */
import { BALLS, unlocked, earnLine, swatch } from './balls.js';
import { $ } from '../core/ui.js';
import { INPUT } from '../core/input.js';

const BAG = { open: false, onPick: null, onOpen: null, canOpen: null, cur: null, ready: false, lift: {} };
export function bagInit(opts) {
  BAG.onPick = opts.onPick; BAG.onOpen = opts.onOpen || null; BAG.canOpen = opts.canOpen || null;
  $('ballChip').addEventListener('click', (e) => { e.stopPropagation(); if (e.detail) $('ballChip').blur(); if (BAG.open) bagClose(); else bagOpen(); });      /* clicked, it keeps no focus: Enter is the game's B */
  /* the keys on the rack (v0.2.60): Esc puts it away rather than opening the menu under it; Space and Enter press the
     focused row and nothing else (not B, not the throw); the arrows walk the rows (sheetnav.js, which a pad's d-pad
     takes too). Enter or Space on the focused chip only opens the rack. The key's own lift is eaten with it */
  const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener('keydown', (e) => {
    const k = e.key, press = k === ' ' || k === 'Enter';
    if (BAG.open && (k === 'Escape' || k === 'Backspace')) { eat(e); bagClose(); return; }
    if (press && (BAG.open || document.activeElement === $('ballChip'))) {
      eat(e); BAG.lift[k] = true; if (e.repeat) return;
      if (!BAG.open) { bagOpen(); return; }
      const f = document.activeElement, row = f && $('ballTray').contains(f) && f.closest('[data-ball]');
      if (row) row.click(); else { const on = $('ballTray').querySelector('.row.on'); if (on) on.focus(); }
    }
  }, true);
  window.addEventListener('keyup', (e) => { if (BAG.lift[e.key]) { BAG.lift[e.key] = false; eat(e); } }, true);
  $('ballTray').addEventListener('click', (e) => {
    const t = e.target.closest('[data-ball]');
    if (t) { e.stopPropagation(); const id = t.dataset.ball; if (t.classList.contains('lock')) { t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); return; } bagClose(); BAG.onPick && BAG.onPick(id, 'tray'); return; }
    if (e.target.closest('.tray')) return;
    bagClose();                                       /* a tap off the card puts the rack away */
  });
}
/* the chip: the ball in hand, its trick (lit when focus is full and the trick is there to spend). museum: the trick in
   force there for every ball (the House Special, in the Museum's trials), and the rack says so */
export function bagShow(b, ready, museum) {
  BAG.cur = b; BAG.ready = !!ready; BAG.museum = museum || null;
  const el = $('ballChip'), tr = museum || b.trick;
  el.querySelector('.sw').style.background = swatch(b);
  el.querySelector('.nm').textContent = b.short;
  el.querySelector('.tk').textContent = tr.name;
  el.classList.toggle('ready', !!ready);
  el.setAttribute('aria-label', 'Your ball: ' + b.name + '. Trick: ' + tr.name + '. Change ball');
  el.classList.add('on');
}
export function bagHide() { $('ballChip').classList.remove('on'); bagClose(); }
export function bagIsOpen() { return BAG.open; }
export function bagOpen() {
  const cur = BAG.cur; if (!cur || (BAG.canOpen && !BAG.canOpen())) return;      /* only while lining up with nothing over the lane (not under the Pass card or a sheet) */
  const rows = BALLS.map(b => {
    const own = unlocked(b), on = b.id === cur.id;
    return '<button class="row' + (on ? ' on' : '') + (own ? '' : ' lock') + '" data-ball="' + b.id + '"' + (own ? '' : ' aria-disabled="true"') + '>' +
      '<i class="sw" style="background:' + swatch(b) + '"></i>' +
      '<span class="tx"><b>' + b.name + '</b><em>' + b.lb + ' lb</em>' + (on ? '<u>in your hands</u>' : '') +
      '<span class="fe">' + (own ? b.feel : earnLine(b)) + '</span>' +
      '<span class="tr">' + (own ? '◆ ' + b.trick.name + ': ' + b.trick.does : '🔒 still to earn') + '</span></span></button>';
  }).join('');
  $('ballTray').querySelector('.list').innerHTML = (BAG.museum ? '<p class="mus">In the Museum every ball\'s focus throw is the ' + BAG.museum.name + '. Its line is still its own.</p>' : '') + rows;
  $('ballTray').classList.add('on'); BAG.open = true;
  BAG.onOpen && BAG.onOpen(true);
  if (INPUT.mode !== 'touch') { const r = $('ballTray').querySelector('.row.on'); if (r) r.focus(); }
}
export function bagClose() { if (!BAG.open) return; $('ballTray').classList.remove('on'); BAG.open = false; BAG.onOpen && BAG.onOpen(false); }
