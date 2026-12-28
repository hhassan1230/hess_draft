#!/usr/bin/env python3
"""RAT CITY — tools/draw/make.py
Draws everything and packs it: assets/art/*.webp + assets/manifest.json. Then run `node build.js`.

A sprite file is a grid: one column per frame, top row inked for daylight, bottom row the same
drawings inked for dark. The game picks the row per pixel, so a rat half in the lamplight is
half black line, half white. The w/h in the manifest is one frame, in stage pixels.
    python3 tools/draw/make.py            everything
    python3 tools/draw/make.py cat king   just these
"""
import os, sys, json, time, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(ROOT, 'assets', 'art'); os.makedirs(OUT, exist_ok=True)
import hand, cast, block, sign
from hand import DAY, NIGHT, Draw
from PIL import Image
K = 3; MAN = {}; only = set(sys.argv[1:]); path = os.path.join(ROOT, 'assets', 'manifest.json')
def tidy(a):       # clean, compressible, nothing visible lost
    a = a.copy(); al = a[..., 3].astype(int); al[al < 6] = 0; al[al > 249] = 255; a[..., 3] = np.where((al == 0) | (al == 255), al, (al // 8) * 8 + 4); a[al == 0] = 0; return a
def save(name, im, **meta):
    f = f'art/{name}.webp'; Image.fromarray(im).save(os.path.join(ROOT, 'assets', f), 'WEBP', lossless=True, quality=100, method=6, exact=False); MAN[name] = dict(file=f, **meta)
def sprite(name, frames, ax, ay, K=K):
    """frames: callables, so nothing is drawn unless it is needed. K: px per stage px; big drawings can take less than 3"""
    if only and name not in only: MAN[name] = old[name]; return
    cols = [fr() for fr in frames]; cols = [c if isinstance(c, tuple) else (c, None) for c in cols]; d0 = cols[0][0]; day = [tidy(d.ink(DAY, K, o)) for d, o in cols]; night = [tidy(d.ink(NIGHT, K, o)) for d, o in cols]
    im = np.vstack([np.hstack(day), np.hstack(night)]); save(name, im, w=round(day[0].shape[1] / K, 2), h=round(day[0].shape[0] / K, 2), ax=ax, ay=ay, n=len(cols))
def flat(name, d, roles, crop=True, **meta):
    if only and name not in only: MAN[name] = old[name]; return
    im = tidy((d() if callable(d) else d).ink(roles, K))
    if crop: ys, xs = np.where(im[..., 3] > 0); im = im[max(0, ys.min() - 2):ys.max() + 3, max(0, xs.min() - 2):xs.max() + 3]
    save(name, im, w=round(im.shape[1] / K, 2), h=round(im.shape[0] / K, 2), ax=.5, ay=.5, **meta)
def mask(name, chans, scale=1.0, **meta):
    if only and name not in only: MAN[name] = old[name]; return
    light = lambda d: (lambda q: np.clip(q[..., 0].astype(np.float32) / 244 * q[..., 3], 0, 255).astype(np.uint8))(d.ink(NIGHT, K)); c = [x if isinstance(x, np.ndarray) else light(x) for x in (chans() if callable(chans) else chans)]
    if scale != 1: c = [cv2.resize(x, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA) for x in c]
    z = np.zeros_like(c[0]); im = np.dstack((c + [z, z])[:3] if len(c) > 1 else [c[0]] * 3); save(name, im, **meta)
old = json.load(open(path)) if only else {}

F = lambda fn, *a, **k: (lambda: fn(*a, **k))
sketch = lambda fn, *a, **k: (lambda: (fn(*a, **k), 'line'))
vermin = lambda fn, **k: [F(fn, 'run', i, **k) for i in range(4)] + [F(fn, 'tug', i, **k) for i in range(2)] + [F(fn, 'dead', 0, **k)]
puss = lambda fn: [F(fn, 'sit', i, l) for i in range(2) for l in (-1, 0, 1)] + [F(fn, 'blink'), F(fn, 'mad', 0), F(fn, 'mad', 1), F(fn, 'nap', 0), F(fn, 'nap', 1), sketch(fn, 'sit', 0, 0)]
t0 = time.time()
sprite('rat', vermin(cast.rat), .5, .41); sprite('rat2', vermin(cast.rat2), .5, .41); sprite('fat', vermin(cast.fat), .5, .48)
sprite('king', [F(cast.king, 'walk', i) for i in range(4)] + [F(cast.king, 'tug', i) for i in range(2)] + [F(cast.king, 'dead', 0)], .462, .945, 2.25)
sprite('king_rage', [F(cast.king, 'walk', i, True) for i in range(4)] + [F(cast.king, 'tug', i, True) for i in range(2)], .462, .945, 2.25)
sprite('cat', puss(cast.cat), .557, .935); sprite('cat2', puss(cast.cat2), .514, .957)
sprite('leap', [F(cast.leap, i) for i in range(2)], .52, .5); sprite('leap2', [F(cast.leap, i, True) for i in range(2)], .52, .5); sprite('paw', [F(cast.paw)], .05, .5); sprite('paw2', [F(cast.paw, 0, True)], .05, .5)
for n, b in (('trap', False), ('trap2', True)): sprite(n, [F(cast.trap, 'set', 0, b), F(cast.trap, 'sprung', 0, b), F(cast.trap, 'caught', 0, b), sketch(cast.trap, 'set', 0, b)], .5, .45)
for n, b in (('bin', False), ('bin2', True)): sprite(n + '_back', [F(cast.binn, 'back', 0, b), sketch(cast.binn, 'back', 0, b)], .5, .945); sprite(n + '_front', [F(cast.binn, 'front', 0, b), sketch(cast.binn, 'front', 0, b)], .5, .945)
sprite('bag', [F(cast.bag, i) for i in range(3)], .5, .912); sprite('token', [F(cast.token, i) for i in range(3)], .5, .9); sprite('truck', [F(cast.truck, i) for i in range(2)], .5, .963); sprite('slice', [F(cast.slice_)], .5, .5)
sprite('lamppost', [block.lamppost], .2, .97); sprite('shed', [block.shed], .5, .963); sprite('stoop', [block.stoop], 0, .942); sprite('hydrant', [block.hydrant], .5, .912); sprite('hatch', [F(block.hatch, i) for i in range(3)], .5, .463); sprite('grate', [block.grate], .5, .5)
sprite('pigeon', [F(block.pigeon, i) for i in range(4)], .48, .91)
sprite('cross', [F(block.cross, i) for i in range(2)], .5, .5); sprite('slash', [F(block.slash, i) for i in range(2)], .5, .5); sprite('burst', [F(block.burst, i) for i in range(2)], .5, .5); sprite('puff', [F(block.puff, i) for i in range(3)], .5, .8)
sprite('ring', [F(block.ring, i) for i in range(3)], .5, .5); sprite('under', [F(block.under, i) for i in range(2)], .5, .5); sprite('arrow', [F(block.arrow), F(block.arrow, 'red'), F(block.arrow, 'teal')], .5, .95); sprite('slot', [F(block.slot, 0), F(block.slot, 1), F(block.slot, 0, False)], .5, .5); sprite('eyes', [block.eyes], .5, .5); sprite('shadow', [block.shadow], .5, .5)
sprite('tag', [F(sign.tag, i) for i in range(4)], .5, .5); sprite('marked', [sign.marked], .5, .5)
# the block: line masks, colored in the shader
mask('facade', lambda: [block.facade()], w=block.FW, h=block.FH); mask('windows', lambda: [block.windows()], .5, w=block.FW, h=block.FH); mask('ground', lambda: [block.ground()], w=block.GW, h=block.GH); mask('skyline', lambda: [block.skyline()], .5, w=1030, h=190); mask('lights', lambda: list(block.lights()), .5, w=block.LW, h=block.LH)
# the interface
def big(fn, u, *a, **k):
    class D(Draw):
        def __init__(self, w, h, seed=1, boil=0, unit=1.0): super().__init__(w, h, seed, boil, u)
    m = sys.modules[fn.__module__]; m.Draw = D; r = fn(*a, **k); m.Draw = Draw; return r
flat('ui_slats', sign.slats, DAY, crop=False); flat('ui_slats_n', sign.slats, NIGHT, crop=False)
flat('ui_rat_word', sign.rat_word, DAY, crop=False); flat('ui_city', sign.city, DAY, crop=False); flat('ui_title_cat', lambda: big(cast.cat2, 1.5), DAY); flat('ui_title_bag', lambda: big(cast.bag, 1.55, 0), DAY); flat('ui_climber', sign.climber, NIGHT)
flat('ui_lost', sign.lost, NIGHT); flat('ui_strikes', sign.strikes, NIGHT, crop=False); flat('ui_rat_w', F(sign.little_rat, 'bone'), NIGHT); flat('ui_rat_y', F(sign.little_rat, 'yellow'), NIGHT)
for n, fn in (('cat', cast.cat), ('cat2', cast.cat2), ('trap', cast.trap), ('trap2', F(cast.trap, big=True)), ('bin', cast.binn), ('bin2', F(cast.binn, big=True)), ('bag', cast.bag), ('slice', cast.slice_), ('king', cast.king), ('token', cast.token), ('truck', cast.truck)): flat('ui_' + n, fn, NIGHT)
def icon():
    d = Draw(64, 64, 9); d.fill([(-4, -4), (68, -4), (68, 68), (-4, 68)], 'black', smooth=False, rough=0, wob=0); r = cast.token(); k = 1; return d
if not only or 'icon' in only:
    base = np.zeros((192, 192, 4), np.uint8); base[..., 3] = 255; t = big(cast.token, 1.36).ink(NIGHT, K); h, w = t.shape[:2]; y, x = (192 - h) // 2, (192 - w) // 2; a = t[..., 3:] / 255.; base[y:y + h, x:x + w, :3] = (t[..., :3] * a).astype(np.uint8); save('icon', base, w=64, h=64, ax=.5, ay=.5)
else: MAN['icon'] = old['icon']
for f in os.listdir(OUT):
    if f[:-5] not in MAN: os.remove(os.path.join(OUT, f))
json.dump(MAN, open(path, 'w'), indent=1); sz = {n: os.path.getsize(os.path.join(ROOT, 'assets', m['file'])) for n, m in MAN.items()}
print(f'{len(MAN)} drawings, {sum(sz.values()) / 1e6:.2f} MB, {time.time() - t0:.0f}s · biggest: ' + ', '.join(f'{n} {s // 1024}K' for n, s in sorted(sz.items(), key=lambda q: -q[1])[:9]))
