#!/usr/bin/env python3
"""Plays whole runs of the built game in a real browser, through real taps on real pixels.
    python3 test/play.py              one winning run and one losing run
    python3 test/play.py win --shots out/
    python3 test/play.py --root DIR   the same two runs on an unzipped build, with the network cut once it has loaded
Needs playwright + Chromium. The clock is stepped, so a seven-minute run takes about one.
Fails on any console error, any error banner, or a run that never reaches its score card."""
import sys, os, threading, http.server, functools, contextlib
from playwright.sync_api import sync_playwright
args = sys.argv[1:]; ROOT = os.path.abspath(args[args.index('--root') + 1] if '--root' in args else os.path.join(os.path.dirname(__file__), '..')); SHOTS = args[args.index('--shots') + 1] if '--shots' in args else None
INIT = """(() => { window.__raf = []; window.__now = 0; window.requestAnimationFrame = cb => { __raf.push(cb); return __raf.length; };
  window.__step = (ms, n) => { for (let i = 0; i < n; i++) { __now += ms; const c = __raf.splice(0); for (const f of c) f(__now); } };
  let s = %d; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();"""
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def play(kind, seed):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    logs, seen = [], set()
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']); pg = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1).new_page()
        pg.on('pageerror', lambda e: logs.append(f'pageerror {e}')); pg.on('console', lambda m: logs.append(m.text) if m.type == 'error' else None); pg.on('requestfailed', lambda r: logs.append('request ' + r.url[:90])); pg.on('request', lambda r: logs.append('OFF-SITE ' + r.url[:90]) if not r.url.startswith(('http://127.0.0.1', 'data:', 'blob:')) else None)
        pg.add_init_script(INIT % seed); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_function('typeof Main !== "undefined"'); pg.wait_for_timeout(500)
        if '--root' in args: pg.context.set_offline(True)
        pg.evaluate("(() => { const u = Sim.update; Sim.update = (g, dt) => { window.__g = g; return u(g, dt); }; const h = UI.handleEvent; window.__ev = {}; UI.handleEvent = (e, g) => { __ev[e.type] = (__ev[e.type] || 0) + 1; __last[e.type] = e; return h(e, g); }; window.__last = {}; const d = Render.draw; window.__draws = 0; Render.draw = () => { if (window.__lite && (++__draws % 12)) return; d(); }; __lite = true; })()")
        step = lambda s: pg.evaluate('n => __step(1000 / 60, n)', max(1, round(s * 60))); ev = pg.evaluate; phase = lambda: ev('__g.phase')
        def tap(x, z, up=0): q = ev('([x, z]) => { const p = Render.project(x, 0, z); return [p.sx, p.sy]; }', [x, z]); pg.mouse.click(q[0], q[1] - up)
        def click(sel): r = ev('s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }', sel); assert r, 'not on screen: ' + sel; pg.mouse.click(*r)
        def shot(n):
            if SHOTS and n not in seen: seen.add(n); os.makedirs(SHOTS, exist_ok=True); ev('window.__lite = false'); step(0.03); pg.wait_for_timeout(250); pg.screenshot(path=os.path.join(SHOTS, f'{kind}_{n}.png')); ev('window.__lite = true')
        def menu(slot, pick):  # open a slot by tapping it, choose an option by its label
            s = ev('id => { const s = __g.slots.find(s => s.id === id); return [s.x, s.z, s.tower ? 30 : 0]; }', slot); tap(*s); step(0.05); pg.wait_for_timeout(330)   # let the buttons finish popping in
            ok = ev('n => { const b = [...document.querySelectorAll("#radial .rbtn")].find(b => b.textContent.toLowerCase().includes(n) && !/off|maxed/.test(b.className)); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }', pick)
            if ok: pg.mouse.click(*ok); step(0.1)
            if ev('UI.isRadialOpen()'): tap(0, -1.2); step(0.05)
            return bool(ok)
        step(0.1); pg.wait_for_timeout(600); step(0.2); shot('title'); pg.mouse.click(195, 430); step(1.6)
        # An arrow is a button for whatever it points at, and people tap the arrow. So the winning run does too: tip, middle, tail.
        used = {'pile': 0, 'slot': 0, 'thief': 0}
        def arrow(want):  # want: a pile's x, a slot's id, or a rat's id
            return ev('''w => { const a = Render.arrows().find(a => typeof w === 'number' ? (a.to.idx !== undefined && Math.abs(a.to.x - w) < 0.1) : (a.to.id === w[0])); return a ? [a.x, a.y, a.h * a.size * (a.ky < 0 ? 1 : -1)] : null; }''', want)
        def tap_arrow(want, k):
            a = arrow(want)
            if a: pg.mouse.click(a[0] + (6, 0, -5)[k % 3] * abs(a[2]) / 58, a[1] + a[2] * (0.15, 0.5, 0.9)[k % 3])
            return bool(a)
        def drop(x, k):  # one bag onto the pile at x, by its arrow
            i = round((x + 2.55) / 2.55); ev('__last.placeBag = null')
            if not tap_arrow(x, k): return tap(x, 2.4)
            used['pile'] += 1; got = ev('__last.placeBag ? __last.placeBag.pile : (UI.isRadialOpen() ? "a build menu" : "nothing")')
            if got != i: logs.append(f'night {ev("__g.night")}: tapped the arrow at pile {i} ({("tip", "middle", "tail")[k % 3]}) and got {got}')
        plan = {1: [('stoopRail', 'cat')], 2: [('lamppost', 'trap'), ('hydrant', 'cat')], 3: [('hydrant', 'cat')], 4: [('scaffolding', 'bin')], 5: [('hydrant', 'cat'), ('stoopRail', 'upgrade')], 6: [('stoopRail', 'upgrade')], 7: [('hydrant', 'upgrade'), ('stoopRail', 'upgrade')], 8: [('hydrant', 'upgrade')], 10: [('hydrant', 'upgrade')]} if kind == 'win' else {}
        big = "(() => { const r = document.getElementById('teach').getBoundingClientRect(); return document.getElementById('teach').className.includes('show') && r.height > 170 ? document.getElementById('teach').textContent : ''; })()"
        guard = 0
        while phase() != 'over' and guard < 4000:
            guard += 1; ph = phase(); fat = ev(big)
            if fat: logs.append('a lesson is covering the board: ' + fat)
            bad = ev("(document.getElementById('stage').innerText.match(/undefined|NaN|null|\\[object/) || [''])[0]")
            if bad: logs.append('printed on screen: ' + bad)
            if ph == 'day':
                step(0.9); n = ev('__g.night')
                if n == 1 and kind == 'win':  # the way a new player does it: trash first, then follow the arrow to the first cat
                    for i, x in enumerate([-2.55, 0, 2.55, 0]): drop(x, i); step(0.7)
                    step(0.6)
                    if tap_arrow(['stoopRail'], 2) or tap_arrow(['hydrant'], 2):
                        used['slot'] += 1; step(0.05); pg.wait_for_timeout(330)
                        if not ev('UI.isRadialOpen()'): logs.append('tapped the first-cat arrow and no menu opened')
                        else: click('#radial .rbtn'); step(0.1)
                    else: logs.append('no arrow for the first cat')
                    if not ev("__g.slots.some(s => s.tower)"): logs.append('no first cat')
                else:
                    for s, what in plan.get(n, []): menu(s, what)
                if kind == 'win' and n in (5, 7, 8):  # hide a bag or two on ordinary nights
                    for _ in range(2):
                        if ev("__g.hand > 0 && __g.slots.some(s => s.tower && s.tower.type === 'bin' && s.tower.bags < 2)"): tap(1.65, -3.3, 30); step(0.4)
                if kind == 'win' and n in (6, 9):
                    while ev("(__g.slots.find(s => s.tower && s.tower.type === 'bin') || {tower: {bags: 0}}).tower.bags"):
                        if not menu('scaffolding', 'take out'): break
                for i, x in enumerate([-2.55, -2.55, 2.55, -2.55, 2.55, 0, 0, 0, 0, 0, 0, 0]):
                    if ev('__g.hand') <= 0: break
                    drop(x, i) if kind == 'win' else tap(x, 2.4); step(0.12)
                step(0.6); shot(f'day{n}'); click('#btn-nightfall'); step(0.05)
                if phase() == 'day': click('#btn-nightfall'); step(0.05)
            elif ph == 'night':
                step(0.12)
                t = ev("""() => { const g = __g, r = g.rats.find(r => r.state === 'drag' && r.carry > 0); if (r && r.type === 'boss') return ['king', r.x, r.z, r.id]; if (r) return ['thief', r.x, r.z, r.id]; const k = g.tokens.find(k => k.age > 0.4); return k ? ['coin', k.x, k.z] : null; }""")
                if t and kind == 'win':
                    ev('__last.recover = __last.tug = null'); hit = t[0] != 'coin' and tap_arrow([t[3]], guard)
                    if hit:
                        used['thief'] += 1
                        if not ev('!!(__last.recover || __last.tug)'): logs.append(f'night {ev("__g.night")}: tapped the arrow over the {t[0]} and nothing happened')
                    else: tap(t[1], t[2], 60 if t[0] == 'king' else 0)
                    shot(t[0])
                if ev('__g.rats.length') >= 10: shot('crowd')
            else: step(0.25); shot(ph)
        step(0.5); pg.wait_for_timeout(900); step(0.3); shot('card'); g = ev('({ result: __g.result, night: __g.night, score: __g.score, tokens: __g.tokensGrabbed + "/" + __g.tokensTotal, lost: __g.lostTotal, stats: __g.stats, ev: __ev, err: (document.getElementById("err") || {}).textContent || "", card: document.querySelector("#overlay h2") ? document.querySelector("#overlay h2").textContent : null, marked: __g.marked })')
        click('[data-act=restart]'); step(0.3); again = ev('[__g.phase, __g.night, __g.score]'); b.close()
    srv.shutdown(); logs = [l for l in logs if 'GPU stall' not in l]
    ok = not logs and not g['err'] and g['card'] and again == ['day', 1, 0] and (kind != 'win' or g['result'] == 'victory') and (kind != 'lose' or g['result'] == 'storm')
    print(f"{'OK  ' if ok else 'FAIL'} {kind}: {g['result']} night {g['night']} · {g['score']} banked · tokens {g['tokens']} · {g['lost']} lost · {g['stats']['recovers']} snatched back · {g['stats']['kills']} swatted · card \"{g['card']}\" · again -> {again}")
    if logs or g['err']: print('   ', logs[:6], g['err'])
    if kind == 'win': print('    arrows tapped:', ' '.join(f'{k}:{v}' for k, v in used.items()))
    print('    events:', ' '.join(f'{k}:{v}' for k, v in sorted(g['ev'].items())))
    return ok
kinds = [a for a in args if a in ('win', 'lose')] or ['win', 'lose']
sys.exit(0 if all([play(k, 7 if k == 'win' else 3) for k in kinds]) else 1)
