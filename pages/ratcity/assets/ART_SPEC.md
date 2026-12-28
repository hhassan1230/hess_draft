# RAT CITY: how the art works

**The one rule.** The block is black and white. Color means something, so nothing gets one unless it earns it (GDD §9):

| Color | Means |
|---|---|
| yellow `#F2C14E` | trash, and anything about to be trash money |
| teal `#2A9D8F`, brighter `#3FC4B3` when upgraded | yours |
| plum `#6B4E71`, deeper `#4A3350` for the king | rats |
| red `#E63946` | trouble: a theft, a mark, the king losing his temper |

**Night flips the paper.** Every drawing exists twice: black line for daylight, white line for dark. The game asks "is it dark here?" for every pixel (`dark()` in `src/stage.js`) and picks the row, so a rat crossing the lamplight flips as he crosses. Night itself is the buildings' shadow coming down the block. There is no other lighting: no glow, no gradient, no drop shadow.

**Two hands.** The city sets type: one typeface, straight, printed. The rats scrawl: the RAT in the title, the tags, the MARKED line, the headline when you lose. If a word is handwritten, a rat wrote it.

**Only living things move,** and they move by changing drawings, about eight to twelve a second. Nothing is bent, tinted or faded. A dead rat is crossed out.

## Files

`assets/art/<id>.webp` is a grid: one column per frame, top row black line, bottom row white line. `assets/manifest.json` has the size of one frame on the 390x844 stage (`w`, `h`), its anchor (`ax`, `ay`, 0 to 1 from the top left; where the feet are) and the number of frames (`n`). Art is 3 px per stage px; the king is 2.25 and the soft-edged shapes 1.5, to spare phone memory (about 88 MB on the graphics chip in all). `node build.js` packs it all into `assets/art.js`.

| Id | Frames, left to right |
|---|---|
| `rat`, `rat2`, `fat` | run x4, pull x2, dead. Seen from above, nose up, because they turn |
| `king`, `king_rage` | walk x4, pull x2 (and dead, for `king`) |
| `cat`, `cat2` | look left / ahead / right, the same three again re-inked, blink, mad x2, asleep x2, pencil sketch |
| `trap`, `trap2` | set, sprung, sprung with somebody in it, sketch |
| `bag` | three different bags |
| `hatch` | shut, being pushed, open |
| `facade`, `ground`, `skyline`, `lights`, `windows` | shapes only, white on black; the shaders color them |

**Swap one drawing:** replace the file with the same grid, fix `w`/`h` if the shape changed, `node build.js`. A real marker drawing, scanned, will fit right in; that is the look.

**Redraw from code:** `python3 tools/draw/make.py [id ...] && node build.js` (needs OpenCV, NumPy, Numba, Pillow). `tools/draw/hand.py` is the oil stick, `cast.py` the characters, `block.py` the street, `sign.py` the lettering. `tools/font.py` bakes the sign typeface, a subset of TeX Gyre Heros Bold (GUST Font License, in `assets/fonts/`).

**Keep:** nothing blinks more than a few times a second, scenery never covers a rat, and `prefers-reduced-motion` stops the re-inking and the shake.
