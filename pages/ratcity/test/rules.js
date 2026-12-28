// node test/rules.js — the promises the game makes, checked one by one. No browser needed.
const { CONFIG: C } = require('../src/config.js'); const { Sim } = require('../src/sim.js');
const rng = seed => { let s = (seed * 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
let pass = 0, fail = 0; const ok = (name, cond, extra) => { cond ? pass++ : fail++; console.log(`${cond ? '  ok  ' : ' FAIL '} ${name}${cond ? '' : '   ' + (extra === undefined ? '' : JSON.stringify(extra))}`); };
const DT = 1 / 60, tick = (g, s, on) => { for (let i = 0; i < Math.round(s * 60); i++) { Sim.update(g, DT); if (on) g.events.forEach(on); g.events.length = 0; } };
const until = (g, f, max, on) => { let t = 0; while (!f() && t < max) { tick(g, DT, on); t += DT; } return f(); };
const fresh = (seed, night, o) => { const g = Sim.createGame(rng(seed)); Sim.startRun(g); tick(g, 3); if (night) Object.assign(g, { night, hand: 0, unlocked: { cat: true, trap: true, bin: true } }); if (o) o(g); g.events.length = 0; return g; };
const build = (g, list) => { const b = g.piles.map(p => p.bags), h = g.hand; g.hand = 99; list.forEach(([s, t, up]) => { Sim.place(g, s, t); if (up) Sim.upgrade(g, s); }); g.hand = h; g.piles.forEach((p, i) => p.bags = b[i]); g.events.length = 0; };
const bait = (g, a, b, c) => [a, b, c].forEach((n, i) => g.piles[i].bags = n);

console.log('\nthe locked formula');
for (const [n, bags] of [[2, 0], [4, 5], [7, 9], [8, 12]]) { const g = fresh(1, n, g => bait(g, Math.min(6, bags), Math.max(0, Math.min(6, bags - 6)), 0)); const size = Sim.waveSize(g); Sim.nightfall(g); ok(`night ${n}, ${bags} bags on the curb: ${C.NIGHTS[n].base} + ${bags >> 1} rats, and that many are queued`, size === C.NIGHTS[n].base + (bags >> 1) && g.queue.length === size, [size, g.queue.length]); }
{ const g = fresh(1, 7, g => { bait(g, 2, 0, 0); g.marked = true; }); ok('MARKED adds a quarter', Sim.waveSize(g) === Math.ceil((C.NIGHTS[7].base + 1) * 1.25)); }
{ const g = fresh(1, 5); build(g, [['scaffolding', 'bin']]); g.hand = 4; const a = Sim.waveSize(g); for (let i = 0; i < 4; i++) Sim.binBag(g, 'scaffolding'); ok('hiding trash in a bin shrinks the night', Sim.waveSize(g) === a - 2 && Sim.binned(g) === 4); }

console.log('\nnight 1 is a lesson, not a loss');
{ let lost = 0, thefts = 0, saves = 0; for (let s = 1; s <= 200; s++) { const g = fresh(s); Sim.place(g, 'stoopRail', 'cat'); while (g.hand) Sim.placeBag(g, Math.floor(g.rng() * 3)); tick(g, 1); Sim.nightfall(g); until(g, () => g.phase !== 'night', 60, e => { if (e.type === 'nearMiss') saves++; if (e.type === 'grab') thefts++; }); lost += g.lostTotal; } ok('200 first nights with a cat and scattered trash, hands off: nothing is ever lost', lost === 0, lost); ok('...and there is always a thief to meet', thefts >= 200 && saves >= 200, [thefts, saves]); }
{ const g = fresh(3); bait(g, 3, 0, 0); g.hand = 0; Sim.nightfall(g); until(g, () => g.phase !== 'night', 60); ok('no cat, no mercy', g.lostTotal > 0); }

console.log('\na thief is worth a tap');
{ const g = fresh(4, 5, g => bait(g, 4, 0, 0)); Sim.nightfall(g); until(g, () => g.rats.some(r => r.state === 'drag'), 40); const r = g.rats.find(r => r.state === 'drag'), before = Sim.liquidBags(g); const hit = Sim.tapNight(g, r.x - r.edgeDir * 0.7, r.z); ok('tapping the bag he is dragging counts as tapping him', hit && hit.kind === 'recover'); tick(g, 1.4); ok('the bag flies home', g.lostTotal === 0 && Sim.liquidBags(g) === before); }
{ const g = fresh(4, 5, g => bait(g, 4, 0, 0)); Sim.nightfall(g); until(g, () => g.rats.some(r => r.state === 'drag'), 40); const r = g.rats.find(r => r.state === 'drag'); g.tokens.push({ id: 999, x: r.x + 0.5, z: r.z, y: 0, age: 0, vx: 0, vz: 0, vy: 0 }); ok('thief and coin under one thumb: the thief wins when you hit him', Sim.tapNight(g, r.x, r.z).kind === 'recover'); ok('...and the coin wins when you hit the coin', Sim.tapNight(g, r.x + 0.5, r.z).kind === 'token'); }

console.log('\nno dead air');
{ let worst = 0; for (const n of [2, 3, 4, 5, 6, 7, 8]) for (let s = 1; s <= 20; s++) { const g = fresh(s, n, g => bait(g, 2, 0, 0)); build(g, [['stoopRail', 'cat', 1], ['hydrant', 'cat', 1]]); Sim.nightfall(g); let busy = 0; while (g.phase === 'night') { Sim.update(g, DT); g.events.length = 0; if (g.rats.length || g.queue.length || g.tokens.length) busy = g.t; } worst = Math.max(worst, g.t - busy); } ok('the night ends within a second of the last rat or coin', worst < 1, worst); }
{ const g = fresh(2, 9, g => bait(g, 1, 0, 0)); build(g, [['stoopRail', 'cat', 1]]); Sim.nightfall(g); until(g, () => g.phase !== 'night', 90); ok('except the quiet night, which takes its time', g.t >= C.NIGHTS[9].len, g.t); }

console.log('\nthe king');
const kingNight = (seed, tap) => { const g = fresh(seed, 10, g => bait(g, 5, 0, 1)); build(g, [['stoopRail', 'cat', 1], ['hydrant', 'cat', 1], ['lamppost', 'trap', 1]]); Sim.nightfall(g); const log = { tugs: 0, rips: 0, took: 0, burst: 0, got: 0, routed: true, bank: null }; let t = 0; while (g.phase !== 'over' && t < 140) { t += DT; Sim.update(g, DT); for (const e of g.events) { if (e.type === 'tug') log.tugs++; if (e.type === 'recover' && e.rat === 'boss') log.rips++; if (e.type === 'escape' && e.rat === 'boss') log.took += e.bags; if (e.type === 'bossDeath') { log.dead = g.t; log.burst = g.tokens.length; log.routed = g.rats.every(r => r.state === 'flee' || r.dead || r.type === 'boss'); } if (e.type === 'bank') { log.bank = e; log.bankAt = t; } if (e.type === 'over') log.overAt = t; } g.events.length = 0; if (tap && g.phase === 'night' && Math.round(t * 60) % 12 === 0) { const k = g.rats.find(r => r.type === 'boss' && r.state === 'drag'); if (k) Sim.tapNight(g, k.x, k.z - 2); else if (log.dead && g.tokens.length) { const c = g.tokens[0]; if (Sim.tapNight(g, c.x, c.z)) log.got++; } } } return { g, log }; };
{ const { log } = kingNight(5, true), idle = kingNight(5, false).log; ok('mash him and he drops bags', log.rips > 0 && log.tugs >= log.rips * C.RATS.boss.grip, log); ok('don\'t, and he keeps them', idle.took > log.took, [idle.took, log.took]); ok('when he falls everyone else runs', log.routed); ok('his coins land while you can still pick them up', log.burst >= C.TOKENS.bossBurst && log.got >= 8, log); ok('the last truck finishes its tally before the score card', log.bank && log.overAt - log.bankAt >= C.TIMING.truckDur, log); }
ok('his health is eight whole slices', C.RATS.boss.hp % 8 === 0);

console.log('\nbins');
{ const g = fresh(1, 5); build(g, [['scaffolding', 'bin']]); g.hand = 2; const s = g.slots.find(s => s.id === 'scaffolding'); ok('a bag in hand goes straight in', Sim.tapDay(g, s.x, s.z).kind === 'stash' && g.hand === 1); g.hand = 0; bait(g, 0, 2, 0); ok('any pile can hide a bag, even the middle one', Sim.stash(g, 1) && Sim.binned(g) === 2); ok('a full-looking bin still opens its menu: upgrade, take out, sell', Sim.slotOptions(g, s).map(o => o.action).join() === 'upgrade,unload,sell'); }
{ const g = fresh(1, 6, g => bait(g, 3, 0, 0)); build(g, [['scaffolding', 'bin'], ['stoopRail', 'cat', 1]]); g.slots[3].tower.bags = 4; Sim.nightfall(g); let bank = null; until(g, () => bank, 90, e => { if (e.type === 'bank') bank = e; }); ok('trucks don\'t look in bins', bank && bank.amount <= 3 && bank.leftBin === 4, bank); }

console.log('\nfingers hit pictures');
{ const g = fresh(1, 4); build(g, [['stoopRail', 'cat', 1], ['scaffolding', 'bin']]); const at = (id, up) => { const s = g.slots.find(s => s.id === id), r = Sim.tapDay(g, s.x, s.z - up); return r && r.slot && r.slot.id === id; }; ok('a cat is tappable by the face', at('stoopRail', 2.2)); ok('a bin is tappable by the lid', at('scaffolding', 1.7)); ok('empty pavement is not a cat', !at('stoopRail', 4)); }

console.log(`\n${fail ? 'FAILED' : 'all good'}: ${pass} ok, ${fail} failed`); process.exit(fail ? 1 : 0);
