#!/usr/bin/env python3
"""RAT CITY — tools/font.py
The city's lettering: TeX Gyre Heros Bold, cut down to the characters the game uses and
embedded in the page, so signs look the same on every phone and nothing is fetched.
Free to use and embed under the GUST Font License (assets/fonts/GUST-FONT-LICENSE.txt);
the cut-down copy carries its own name, as that license asks. Run: python3 tools/font.py
"""
import os, io, base64, glob, shutil
from fontTools import subset
from fontTools.ttLib import TTFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'assets', 'fonts'); SRC = '/usr/share/texmf/fonts/opentype/public/tex-gyre/texgyreheros-bold.otf'
o = subset.Options(); o.layout_features = ['kern', 'liga']; o.name_IDs = ['*']; o.notdef_outline = True; o.hinting = False; f = TTFont(SRC); s = subset.Subsetter(o)
s.populate(unicodes=list(range(0x20, 0x7F)) + [0xA0, 0xD7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026]); s.subset(f)
for r in f['name'].names:
    if r.nameID in (1, 4, 16): r.string = 'Rat City Sign'
    elif r.nameID == 6: r.string = 'RatCitySign-Bold'
    elif r.nameID == 0: r.string = 'Subset of TeX Gyre Heros Bold, copyright 2006, 2009 B. Jackowski and J. M. Nowacki (on behalf of TeX users groups). GUST Font License.'
f['CFF '].cff.fontNames[0] = 'RatCitySign-Bold'; f.flavor = 'woff'; b = io.BytesIO(); f.save(b); d = b.getvalue()
for old in glob.glob(os.path.join(OUT, '*.woff')): os.remove(old)
open(os.path.join(OUT, 'RatCitySign-Bold.woff'), 'wb').write(d); lic = '/usr/share/texmf/doc/fonts/tex-gyre/GUST-FONT-LICENSE.txt'
if os.path.exists(lic): shutil.copy(lic, OUT)
open(os.path.join(OUT, 'fonts.css'), 'w').write("/* Rat City Sign: a subset of TeX Gyre Heros Bold, GUST Font License. See tools/font.py */\n@font-face { font-family: 'Rat City Sign'; font-weight: 700; font-style: normal; font-display: block; src: url(data:font/woff;base64," + base64.b64encode(d).decode() + ") format('woff'); }\n"); print(len(d) // 1024, 'KB')
