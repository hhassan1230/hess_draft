# RAT CITY

A tower defense about wanting. Your trash is your money, and your money is what the rats come for.

**Play:** open `index.html`. It is fully offline: no CDN, no requests, works served or double-clicked.

**Put it live:** upload three files, keeping the folders: `index.html`, `vendor/three.min.js`, `assets/art.js`. If one is missing, the page says which. Every build has a number (top of `index.html`, and in `?debug`), and the page asks for its own art by that number, so a browser can't mix in an old cached file.

**Change something:** edit `src/`, then `node build.js`. It repacks the art and regenerates `index.html`, unminified. It refuses to build if a drawing is missing. (`--cdn` makes a preview that loads three.js from cdnjs.)

| Want to change | Go to |
|---|---|
| any number: waves, costs, the king, timing | `src/config.js` |
| any line of text (`LOCKED` lines come from the GDD) | `COPY` in `src/config.js` |
| a drawing | replace `assets/art/<id>.webp`, run `node build.js`. See `assets/ART_SPEC.md` |
| the rules | `src/sim.js` (pure logic, no pictures) |
| the paper, the lens, how night falls | `src/stage.js` |
| which drawing shows when | `src/render.js` |
| hits, puffs, the two pigeons | `src/fx.js` |
| the interface | `src/ui.js`, `src/style.css` |
| sound (all synthesized) | `src/audio.js` |

**Tests**
- `node test/rules.js`: the promises the game makes, one by one. Seconds.
- `node test/feel.js . 300 newbie,casual,good`: simulated one-thumb players; what each night *feels* like (thefts, saves, dead air). Add a fourth argument to try numbers without editing: `"C.NIGHTS[8].base=33"`.
- `python3 test/play.py`: plays a full win and a full loss in a real browser through real taps. Needs Playwright. `--shots DIR` for pictures. `--root DIR` plays an unzipped build with the network cut.
- `node test/sim_test.js`, `node test/boss_debug.js`: the original balance tables and boss trace.

**On a phone:** `index.html?debug` shows phase, rats, draw calls and fps. Any error prints itself in a red banner.

`BUILD_LOG.md` has what changed, why, and what a human still has to judge.
