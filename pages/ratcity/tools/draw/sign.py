"""RAT CITY — tools/draw/sign.py
Two hands write in this game. The city sets type: straight, printed, the same every time.
The rats scrawl. So anything lettered by hand is theirs: the RAT in the title, the tags on
the wall, the line they leave when the block is marked.
"""
from hand import *
S, C, PI = np.sin, np.cos, np.pi

def _scrub(d, pts, w=9.5, n=3, gap=7.2, seed=0, col='ink'):
    """A fat stroke the way you make one with a thin stick: over and over, side by side, not quite lined up."""
    p = curve(pts, step=6); t = np.gradient(p, axis=0); t /= np.maximum(1e-6, np.hypot(*t.T))[:, None]; nrm = np.stack([-t[:, 1], t[:, 0]], 1); r = np.random.default_rng([seed, len(pts)])
    for i in range(n):
        o = (i - (n - 1) / 2) * gap; q = p + nrm * o; a, b = r.uniform(-7, 5, 2); q[0] -= t[0] * a; q[-1] += t[-1] * b; q = q[::4] if len(q) > 12 else q; d.line(np.vstack([q, p[-1:] + nrm[-1:] * o + t[-1:] * b]) if len(p) > 12 else q, w, col, wob=1.5, press=.3, rough=.75, dry=(.06, .0, .1)[i % 3], lam=38)

def _climber(d, X):
    d.line([(X, 178), (X - 4, 200), (X + 12, 212), (X + 3, 234)], 8, taper=(0, 20))
    for s in (-1, 1):
        d.line([(X + s * 22, 86), (X + s * 44, 72), (X + s * 50, 52)], 9); d.line([(X + s * 26, 146), (X + s * 48, 176), (X + s * 54, 212)], 12)
        for a in (-.5, .1, .7): d.line([(X + s * 50, 52), (X + s * 50 + 13 * S(a * s), 52 - 13 * C(a))], 4, wob=.2)
        for a in (-.6, 0, .6): d.line([(X + s * 54, 212), (X + s * 54 + 15 * S(a), 212 + 15 * C(a))], 4.6, wob=.2)
    d.fill([(X, 4), (X + 14, 28), (X + 20, 56), (X + 32, 84), (X + 28, 112), (X + 40, 146), (X + 28, 176), (X, 186), (X - 28, 176), (X - 40, 146), (X - 28, 112), (X - 34, 84), (X - 20, 56), (X - 14, 28)], 'plum', off=(2.6, 1.6))
    for s in (-1, 1): d.fill([(X + s * 17, 52), (X + s * 40, 42), (X + s * 44, 66), (X + s * 25, 78)], 'plum')
    for s in (-1, 1): d.line([(X + s * 4, 4), (X + s * 15, 29), (X + s * 20, 50), (X + s * 40, 38, .8), (X + s * 46, 64), (X + s * 25, 78), (X + s * 35, 98), (X + s * 31, 114), (X + s * 43, 146), (X + s * 29, 176), (X - s * 4, 188)], 9.4, press=.3, rough=.6)
    d.line([(X - 5, 7), (X, 0), (X + 5, 7)], 9); d.lines([[(X - 18, 104), (X + 17, 96)], [(X - 20, 122), (X + 20, 114)], [(X - 22, 141), (X + 22, 133)], [(X - 17, 158), (X + 18, 151)]], 5.4, dry=.15)
    for s in (-1, 1): d.dot(X + s * 10, 40, 6.2, 'paper').dot(X + s * 10 + .6, 39.4, 2.6, 'ink'); d.lines([[(X + s * 13, 18), (X + s * 38, 7)], [(X + s * 14, 24), (X + s * 40, 24)]], 3, wob=.3)

def climber(k=0, seed=205):
    d = Draw(136, 250, seed, k); d.at(6, 12); _climber(d, 62); return d

def rat_word(k=0, seed=201):
    """RAT, five slats high, with whatever was in his hand. The A is him."""
    d = Draw(384, 250, seed, k); d.at(6, 12); X = 187
    _scrub(d, [(30, 8), (27, 90), (23, 218)], seed=1); _scrub(d, [(16, 16), (70, 6), (112, 34), (103, 80), (62, 106), (24, 113)], seed=2); _scrub(d, [(52, 106), (84, 158), (118, 220)], seed=3)
    _scrub(d, [(248, 24), (302, 14), (366, 12)], seed=4); _scrub(d, [(306, 14), (304, 90), (301, 222)], seed=5)
    _climber(d, X); return d
def city(seed=203):
    """An enamel station sign, three slats high."""
    d = Draw(358, 144, seed); d.fill([(-4, -4), (362, -4), (362, 148), (-4, 148)], 'black', smooth=False, rough=0, wob=0); d.fill([(-4, 11), (362, 11), (362, 14.6), (-4, 14.6)], 'bone', smooth=False, rough=.15, wob=.05); d.type(178, 80, 'CITY', 142, 'bone', wear=.2); return d
def slats(seed=204):
    """The roll-down gate. 48 apart, and everything printed on it keeps to the same lines."""
    d = Draw(390, 192, seed)
    for i in range(4): y = 34 + i * 48; d.line([(-8, y), (120, y + .5), (260, y - .4), (398, y)], 2.4, wob=.4, dry=.08, lam=60)
    return d

# ------------------------------------------------------------------------------------ their handwriting ---
import json, os
LET = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'letters.json')))
def scrawl(d, x, y, text, h, w, col='red', seed=1, lean=.06, dry=.05, loose=1.0, under=0):
    """Lowercase, in a hurry. No letter comes out the same twice. h = height of a tall letter."""
    r = np.random.default_rng(seed); px = x; todo = []
    for ch in text:
        if ch == ' ': px += h * (.34 + r.uniform(-.05, .08)); continue
        lw, strokes = LET[ch]; k = h * r.uniform(.90, 1.13); a = r.normal(0, .055 * loose); sl = lean + r.normal(0, .07 * loose); by = y + r.normal(0, .035 * h * loose); wd = k * r.uniform(.94, 1.16)
        for c, o, p in strokes:
            q = np.array(p, np.float32); j = r.normal(0, .028 * loose, q.shape); q = q + j; q[:, 1] -= 1; X = q[:, 0] * wd - q[:, 1] * k * sl; Yy = q[:, 1] * k; X, Yy = X * C(a) - Yy * S(a), X * S(a) + Yy * C(a)
            pts = [(px + u, by + v) for u, v in zip(X, Yy)]
            if o: pts = pts + pts[:2]
            todo.append((pts, w * r.uniform(.88, 1.16), bool(c) or len(pts) < 3))
        px += lw * wd + h * .075
    if under:                                          # keeps it readable where it crosses the storefront's lines
        for pts, ww, sm in todo: d.line(pts, ww + under, 'black', smooth=sm, wob=0, press=0, rough=.2)
    for pts, ww, sm in todo: d.line(pts, ww, col, smooth=sm, wob=.35, press=.3, dry=dry, taper=(0, w * 1.2))
    return px

def tag(k=0, seed=211):
    """One lost bag, one of these on the wall. A rat, in about four strokes."""
    d = Draw(76, 52, seed + k); s = 1; w = 4.2
    if k == 1: d.at(76, 0, 0, -1, 1)
    if k == 2: d.at(2, 3, .10)
    if k == 3: d.at(74, 6, -.12, -1, .9)
    d.line([(14, 36), (18, 22), (32, 14), (48, 18), (62, 32), (50, 37), (30, 38), (12, 37)], w, 'red', press=.3, wob=1).line([(44, 18), (46, 9), (54, 12), (53, 22)], w * .9, 'red').line([(14, 34), (6, 30), (4, 20), (10, 12), (6, 5)], w * .85, 'red', taper=(0, 10)); d.dot(54, 27, 2, 'red'); d.lines([[(24, 38), (22, 46)], [(44, 38), (46, 46)]], w * .85, 'red'); d.line([(60, 33), (70, 36)], 2, 'red'); return d

def marked(seed=221):   # locked line, GDD §11
    d = Draw(300, 58, seed); scrawl(d, 8, 25, 'the first bag was enough.', 18.4, 3.5, seed=5, dry=0, under=6.5); scrawl(d, 20, 50, "it's never enough now.", 18.4, 3.5, seed=8, dry=0, under=6.5); return d
def lost(seed=231):     # when the block is theirs, so is the headline
    d = Draw(372, 156, seed); scrawl(d, 10, 72, 'they took', 60, 9.5, seed=3, dry=.08); scrawl(d, 26, 142, 'the block.', 60, 9.5, seed=6, dry=.08); return d

# -------------------------------------------------------------------------------------- small, for the UI ---
def little_rat(col='bone', seed=241):
    d = Draw(56, 24, seed, 0, .42); d.fill([(12, 20), (15, 10), (26, 6), (38, 9), (53, 19), (42, 21), (24, 21)], col, rough=.1, wob=.4); d.dot(37, 7.2, 3.8, col); d.line([(15, 18), (8, 19), (3, 14), (4, 5)], 3, col); d.lines([[(20, 20), (17, 23.4)], [(38, 20), (41, 23.4)]], 3, col, wob=.1); return d
def strikes(seed=251):  # nine of them. the ninth is the last
    d = Draw(9 * 28, 26, seed, 0, .5); r = np.random.default_rng(4)
    for i in range(9): x = i * 28; q = r.normal(0, 1.2, 8); d.line([(x + 3 + q[0], 3 + q[1]), (x + 21 + q[2], 23 + q[3])], 5, 'red', press=.3, wob=.4).line([(x + 22 + q[4], 3 + q[5]), (x + 2 + q[6], 22 + q[7])], 5, 'red', press=.3, wob=.4)
    return d
