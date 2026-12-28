"""RAT CITY — tools/draw/block.py
The block. Black and white, because color is information here (GDD §9): if it isn't trash,
a rat, one of yours, or trouble, it has no business being a color.
"""
from hand import *
from cast import cat, cat2, bag, rat, S, C, PI

FX0, FY0, FW, FH = -320, 50, 1030, 118           # the storefronts: stage x, y, and size of the painted strip
WALL = 164                                        # where buildings meet sidewalk

def facade():
    """White line on black. The buildings have the sun behind them, so they are always in shade."""
    d = Draw(FW, FH, 71); d.at(-FX0, -FY0); B = 'bone'; L = lambda *p, **k: d.line(list(p), k.pop('w', 2.4), B, **k)
    # shuttered shop: a gate, a blank sign
    L((-2, 62), (102, 63), w=3).line([(6, 80), (98, 79)], 3, B); L((11, 80), (12, 164), w=3); L((95, 79), (94, 164), w=3)
    for i in range(8): L((14, 90 + i * 9.4), (92, 90.6 + i * 9.4), w=1.5, dry=.12)
    L((47, 156), (58, 156), (58, 162), w=2.6, smooth=False)
    L((103, 50), (104, 164), w=3.2)
    # the deli
    d.fill([(108, 64), (286, 62), (295, 97), (100, 99)], B, smooth=False, rough=.3); d.type(197.5, 81.5, 'DELI GROCERY', 23.5, 'black')
    L((113, 106), (114, 150), (213, 149), (213, 105), w=2.8, smooth=False); L((112, 157), (214, 156), w=2.2); L((163, 106), (163, 149), w=2)
    rng = np.random.default_rng(3)
    for y in (121, 135, 149):
        if y < 149: L((116, y), (211, y), w=1.5)
        x = 118
        while x < 205:
            w, h = rng.uniform(4.4, 9), rng.uniform(6.4, 10.5)
            if abs(x + w / 2 - 163) > w / 2 + 2: L((x, y - 1.4), (x, y - h), (x + w, y - h), (x + w, y - 1.4), w=1.4, smooth=False, wob=.3)
            x += w + rng.uniform(2.2, 4)
    L((225, 104), (225, 164), w=2.8); L((262, 104), (261, 164), w=2.8); L((231, 111), (231, 143), (255, 143), (255, 111), (230, 111), w=2, smooth=False); L((252, 150), (252, 154), w=2.6)
    L((272, 164), (272, 124), (286, 124), (286, 164), w=2, smooth=False); L((275, 131), (283, 131), w=1.6)          # the ice box nobody uses
    L((296, 50), (296, 164), w=3.2)
    # the alley is black. that is all it is. a fire escape comes down one side
    L((384, 50), (383, 164), w=3.2); L((364, 50), (364, 92), w=2).line([(376, 50), (376, 92)], 2, B)
    for y in (58, 67, 76, 85): L((364, y), (376, y), w=1.8)
    L((352, 56), (383, 56), w=2.6)
    # what a wider window shows: more of the same block, quieter
    for x0, n, w0 in ((-314, 3, 34), (396, 3, 38)):
        for i in range(n):
            x = x0 + i * (w0 + 14); L((x, 70), (x, 128), (x + w0, 128), (x + w0, 70), (x - 1, 70), w=2, smooth=False); L((x, 99), (x + w0, 99), w=1.6); L((x - 4, 133), (x + w0 + 4, 133), w=2.8)
    L((-166, 50), (-166, 164), w=3.2); L((-100, 164), (-100, 82), (-66, 82), (-66, 164), w=2.6, smooth=False); L((-92, 90), (-92, 122), (-74, 122), (-74, 90), (-93, 90), w=1.8, smooth=False); L((-108, 76), (-58, 76), w=3); L((-154, 78), (-154, 138), (-114, 138), (-114, 78), (-155, 78), w=2, smooth=False); L((-52, 78), (-52, 138), (-12, 138), (-12, 78), (-53, 78), w=2, smooth=False); L((-134, 78), (-134, 138), w=1.6); L((-32, 78), (-32, 138), w=1.6)
    L((556, 50), (556, 164), w=3.2)
    for i in range(8): x = 566 + i * 18; L((x, 96), (x, 164), w=2)
    L((558, 100), (710, 98), w=2.2); L((558, 158), (710, 158), w=2.2)
    d.line([(-320, 164.5), (-100, 163.6), (195, 164.6), (450, 163.8), (710, 164.5)], 3.4, B); return d

def windows():
    """Glass, one value per pane: the brighter it is here, the sooner that light comes on."""
    d = np.zeros((FH * 3, FW * 3), np.uint8); r = lambda x0, y0, x1, y1, v: cv2.rectangle(d, (int((x0 - FX0) * 3), int((y0 - FY0) * 3)), (int((x1 - FX0) * 3), int((y1 - FY0) * 3)), v, -1)
    r(114, 105, 213, 149, 255); r(226, 104, 261, 163, 240)
    for i, v in enumerate((90, 0, 150)): r(-314 + i * 48, 70, -280 + i * 48, 128, v)
    for i, v in enumerate((0, 170, 110)): r(396 + i * 52, 70, 434 + i * 52, 128, v)
    r(-154, 78, -114, 138, 130); r(-52, 78, -12, 138, 0); return d

GX0, GW, GH = -65, 520, 480                        # one stretch of sidewalk; it repeats sideways
def ground():
    """Only the joints. Everything the eye should land on is standing on top."""
    d = Draw(GW, GH, 72)
    for y in (78, 156, 234, 312, 390): d.line([(-6, y), (130, y + .8), (260, y - .8), (390, y + .6), (526, y)], 1.7, wob=.7, dry=.42, press=.4)
    for x in (48, 146, 244, 342, 440): X = x - GX0; X %= GW; d.line([(X, -4), (X + .8, 230), (X, 464)], 1.7, wob=.7, dry=.42, press=.4)
    d.line([(-8, 474), (130, 473.4), (260, 474.4), (400, 473.6), (528, 474)], 3.4, wob=.5, dry=.06); return d

def skyline():
    """Whose shadow is on the sidewalk: roofs, bulkheads, a water tower. White = shade. The leading edge of every night."""
    W, H = 1030, 190; d = Draw(W, H, 73); X = lambda x: x - FX0
    def box(x, w, h): d.fill([(X(x), -8), (X(x + w), -8), (X(x + w), h), (X(x), h)], 'bone', smooth=False, rough=.25, wob=.4)
    for q in ((-330, 130, 80), (-300, 30, 104), (-206, 190, 52), (-150, 18, 78), (-22, 78, 34), (-6, 13, 54), (52, 196, 66), (92, 40, 78), (246, 62, 40), (304, 96, 62), (396, 80, 34), (470, 130, 76), (500, 24, 98), (596, 124, 48)): box(*q)
    def tower(x, y, s):
        for a in (-13, 0, 13): d.line([(X(x + a * s), y - 4), (X(x + a * s), y + 30 * s)], 3 * s, 'bone', rough=.2)
        d.line([(X(x - 13 * s), y + 2), (X(x + 13 * s), y + 28 * s)], 2 * s, 'bone', rough=.2).line([(X(x + 13 * s), y + 2), (X(x - 13 * s), y + 28 * s)], 2 * s, 'bone', rough=.2)
        d.fill([(X(x - 19 * s), y + 29 * s), (X(x + 19 * s), y + 29 * s), (X(x + 18 * s), y + 68 * s), (X(x - 18 * s), y + 68 * s)], 'bone', smooth=False).fill([(X(x - 23 * s), y + 66 * s), (X(x + 23 * s), y + 66 * s), (X(x), y + 88 * s)], 'bone', smooth=False)
    tower(350, 60, .92); tower(-250, 78, .9); tower(560, 74, .95); return d

LX0, LY0, LW, LH = 0, 164, 390, 316
def lights():
    """Where it is still day after dark. Red channel: the deli. Green: the lamppost."""
    a, b = Draw(LW, LH, 74), Draw(LW, LH, 75)
    for poly in ([(113, -6), (161, -6), (140, 92), (70, 92)], [(165, -6), (214, -6), (222, 92), (145, 92)], [(226, -6), (262, -6), (304, 136), (244, 136)]): a.fill(poly, 'bone', smooth=False, rough=.3, wob=.6)
    b.fill([(118 + 88 * C(t), 238 + 50 * S(t)) for t in np.linspace(0, 2 * PI, 16, endpoint=False)], 'bone', rough=.35, wob=1.3)
    return a, b

# ---------------------------------------------------------------- the four places you can build ---
def lamppost(seed=81):
    d = Draw(90, 200, seed); d.at(4, 6); d.line([(14, 186), (14, 120), (13, 60), (15, 30), (26, 11), (44, 6), (59, 15), (61, 28)], 5).line([(2, 188), (27, 188)], 5.4).line([(6, 179), (22, 179)], 4.4).line([(7, 179), (9, 160), (13, 148)], 3.2).line([(21, 179), (19, 160), (15, 148)], 3.2)
    d.line([(17, 50), (31, 46), (34, 33), (26, 27), (20, 35), (27, 39)], 2.6); d.fill([(51, 30), (71, 30), (76, 46), (47, 46)], 'ink', smooth=False); d.line([(48, 49), (75, 49)], 2.8); return d
def shed(seed=82):
    d = Draw(134, 136, seed); d.at(4, 4); d.fill([(4, 14), (122, 11), (123, 42), (4, 44)], 'paper', smooth=False); d.line([(4, 13), (122, 10), (123, 42), (4, 45), (4, 12)], 4, smooth=False)
    for x in (33, 62, 92): d.line([(x, 14), (x, 42)], 2.2, dry=.12)
    d.line([(-1, 49), (127, 46)], 4); d.line([(13, 49), (12, 126)], 4.6).line([(113, 48), (114, 126)], 4.6); d.line([(6, 127), (19, 127)], 4).line([(107, 127), (121, 127)], 4); d.line([(14, 60), (112, 112)], 2.2, dry=.12).line([(112, 60), (14, 112)], 2.2, dry=.12); return d
def stoop(seed=83):
    d = Draw(104, 104, seed); d.at(0, 6)
    for i in range(5): y = 90 - i * 14; x = 72 - i * 14; d.line([(-6, y), (x, y), (x - 1, y - 14)], 3.6, smooth=False)
    d.line([(84, 92), (84, 46), (76, 39)], 5).line([(84, 48), (28, -6)], 4.2)
    for i in range(1, 4): x = 84 - i * 15; d.line([(x, 90 - i * 14), (x, 49 - i * 14)], 2.8)
    d.line([(76, 92), (93, 92)], 4.4); d.line([(2, -4), (2, 91)], 4); return d
def hydrant(seed=84):
    d = Draw(54, 68, seed); d.at(4, 5); d.fill([(12, 56), (13, 27), (17, 15), (29, 15), (33, 27), (34, 56)], 'ink'); d.line([(6, 57), (40, 57)], 5).line([(8, 28), (38, 28)], 4.4).line([(23, 14), (23, 7)], 6).line([(5, 38), (12, 38)], 8).line([(34, 38), (41, 38)], 8); d.dot(23, 40, 5, 'paper'); d.dot(23, 40, 2, 'ink'); return d

def hatch(state=0, seed=85):
    """Cellar doors in front of the deli. 0 shut, 1 something is pushing, 2 open."""
    d = Draw(134, 82, seed, state); d.at(7, 4)
    if state < 2:
        o = 5 * state; d.fill([(28, 8), (92, 8), (94, 58), (26, 58)], 'paper', smooth=False)
        if state: d.fill([(58 - o, 12), (62 + o, 12), (60, 56)], 'black', smooth=False)
        for s in (0, 1):
            X = (lambda x: x) if not s else (lambda x: 120 - x); d.line([(X(59 - o * .8), 9 - o * .5), (X(27), 8), (X(25), 59), (X(59 - o * .4), 58 - o)], 3.6, smooth=False); d.line([(X(59 - o * .8), 9 - o * .5), (X(59 - o * .4), 58 - o)], 2.6)
            for i in range(4): d.line([(X(33 + i * 6), 17 + i * 1), (X(32 + i * 6), 50 - i * .5)], 1.8, dry=.3)
            d.line([(X(50), 34), (X(50), 40)], 3.4)
    else:
        d.fill([(32, 10), (88, 10), (90, 58), (30, 58)], 'black', smooth=False); d.line([(32, 10), (88, 10), (90, 58), (30, 58), (32, 9)], 3.6, smooth=False)
        for i in range(4): d.line([(39, 24 + i * 9.6), (81, 24 + i * 9.6)], 2, 'bone', dry=.2)
        for s in (0, 1):
            X = (lambda x: x) if not s else (lambda x: 120 - x); d.fill([(X(32), 10), (X(6), 1), (X(0), 48), (X(30), 58)], 'paper', smooth=False); d.line([(X(32), 10), (X(6), 1), (X(0), 48), (X(30), 58)], 3.6, smooth=False)
            for i in range(4): d.line([(X(9 + i * 5.4), 9 + i * 2), (X(5 + i * 6.2), 43 + i * 2.6)], 1.8, dry=.3)
    return d
def grate(seed=86):
    d = Draw(74, 36, seed); d.at(4, 4); d.fill([(4, 3), (62, 3), (65, 26), (1, 26)], 'black', smooth=False); d.line([(4, 3), (62, 3), (65, 26), (1, 26), (4, 2)], 3.2, smooth=False)
    for i in range(6): d.line([(13 + i * 8, 5), (11 + i * 8.6, 25)], 2.4)
    return d

def pigeon(k=0, seed=87):
    d = Draw(50, 44, seed, k); d.at(4, 4)
    if k < 2:
        hx, hy = (30, 10) if k == 0 else (36, 27); d.fill([(4, 24), (14, 15), (26, 15), (32, 22), (26, 30), (12, 30)], 'ink'); d.line([(28, 20), (hx, hy)], 6.4); d.dot(hx + 1, hy - 1, 4.4); d.line([(hx + 4, hy), (hx + 9, hy + (1 if k == 0 else 5))], 2.2); d.dot(hx + 2, hy - 2, 1.2, 'paper'); d.line([(16, 30), (16, 36)], 2).line([(22, 30), (22, 36)], 2); d.line([(12, 21), (22, 23)], 1.8, 'paper')
    else:
        u = -1 if k == 2 else 1; d.fill([(8, 22), (18, 16), (30, 18), (34, 22), (26, 27), (14, 27)], 'ink'); d.dot(35, 19, 4); d.line([(38, 19), (43, 20)], 2.2); d.fill([(14, 20), (26, 20), (20, 20 + u * 17), (8, 20 + u * 13)], 'ink', smooth=False); d.line([(6, 23), (0, 26)], 3.4)
    return d

# ------------------------------------------------------------------------------ marks that mean something ---
def cross(k=0, seed=111):   # a dead rat gets crossed out
    d = Draw(86, 86, seed); d.line([(14, 12), (40, 40), (72, 74)], 8.6, press=.35, rough=.8, dry=.1)
    if k: d.line([(73, 14), (44, 42), (13, 72)], 8.6, press=.35, rough=.8, dry=.1)
    return d
def slash(k=0, seed=112):
    d = Draw(76, 60, seed, k); n = 3
    for i in range(n): o = i * 13; d.line([(18 + o, 6 + i * 2), (12 + o, 26), (2 + o + 4, 50 - i * 2)] if k == 0 else [(12 + o, 26), (6 + o, 50 - i * 2)], 5.2, taper=(8, 16), rough=.7, dry=.05)
    return d
def burst(k=0, seed=113):
    d = Draw(150, 130, seed, k); r0, r1 = ((30, 54), (46, 60))[k]
    for i in range(11): a = i / 11 * 2 * PI + .2; q = 1 + .22 * (-1) ** i; d.line([(75 + r0 * C(a), 65 + r0 * .86 * S(a)), (75 + r1 * q * C(a), 65 + r1 * q * .86 * S(a))], 5 - k * 1.4, taper=(0, 6), rough=.6)
    return d
def puff(k=0, seed=114):
    d = Draw(56, 44, seed, k); r = (7, 10, 9)[k]; w = (3, 2.6, 1.8)[k]
    for x, y, s in ((18 - k * 3, 28, 1), (30, 20 - k * 3, 1.15), (41 + k * 3, 29, .9)): d.line([(x + r * s * C(t), y + r * s * S(t)) for t in np.linspace(2.6 + k, 2.6 + k + (5.6, 4.6, 2.6)[k], 9)], w, dry=.1 * k)
    return d
def ring(k=0, seed=115):   # somebody circled him
    d = Draw(120, 116, seed, k); t0 = (-1.2, .9, 2.8)[k]; d.line([(60 + (46 + 2.6 * S(t * 1.7 + k)) * C(t) + (t - t0) * .5, 58 + (43 + 2.6 * C(t * 1.3 + k)) * S(t)) for t in np.linspace(t0, t0 + 6.9, 22)], 5.4, 'red', press=.3, rough=.6); return d
def under(k=0, seed=116): d = Draw(120, 26, seed, k); d.line([(6, 10), (60, 7), (114, 11)], 5, 'red', dry=.08); d.line([(108, 15), (56, 17), (16, 18)], 3.4, 'red', dry=.12); return d
def arrow(col='yellow', seed=117): d = Draw(50, 58, seed); d.line([(25, 4), (25, 46)], 8, col); d.line([(8, 30), (25, 51), (43, 29)], 8, col, smooth=False); return d
def slot(k=0, on=True, seed=118):   # an empty place to build
    d = Draw(92, 82, seed, k); I = 'teal' if on else 'ink'; w = 4.4 if on else 2; q = [(46 + 38 * C(t) + (t - 4) * .4, 41 + 33 * S(t)) for t in np.linspace(4 + k, 4 + k + 6.7, 20)]; d.line(q, w, I, dry=0 if on else .35)
    if on: d.line([(46, 27), (46, 55)], 5.4, I).line([(31, 41), (61, 41)], 5.4, I)
    return d
def eyes(seed=119): d = Draw(26, 14, seed); d.dot(7, 7, 2.7, 'bone').dot(18, 7, 2.7, 'bone'); return d
def shadow(seed=120): d = Draw(60, 22, seed); d.fill([(30 + 26 * C(t), 11 + 7 * S(t)) for t in np.linspace(0, 2 * PI, 10, endpoint=False)], 'black'); return d
