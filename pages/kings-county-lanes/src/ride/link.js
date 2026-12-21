/* the round trip: the A between the alley and Place of Sands, page to page in the same tab (spec 2026-12-04).
   Home: down the stair on its own (not hosted), Place of Sands' page is fetched while the ride plays, at the very address
   the tab will go to, flag and all (the browser's cache knows a page by its whole address, so the prefetch's copy is the
   one the page change opens: v0.2.56; before, the page came over twice); the tunnel waits for its answer as it waits for a
   host, a minute at most; once it has
   answered with Place of Sands, the ride plays on to Mott Av, its sky comes over the picture, and the tab goes to
   ../place-of-sands/?from=kcl. Anything else (the preview, no Place of Sands beside it, no connection): the front door, as
   before. In: ../kings-county-lanes/?ride=in&day=0.62 from Place of Sands' A (the day Place of Sands' own, 0 to 1) boots
   straight into the ride in. Each page reads its flag once and takes it off its address. */
export const LINK = {
  rideIn: false, day: null,          /* this page came in off Place of Sands' A, and its day */
  pos: 'idle',                       /* Place of Sands' page: idle, loading, ready, failed */
  left: false,                       /* the tab went to Place of Sands (a page the browser keeps comes back to the front door) */
  veiled: false,
  PAGE: '../place-of-sands/',
  FLAG: '?from=kcl',                 /* on the address the tab goes to, and so on the one the prefetch asks for */
  /* the page must be a Place of Sands that knows the round trip: the kit's two head lines sit straight after its title and
     name from-kcl; Place of Sands 1.0 has neither, and riding on to it would send the rider to a page that does not know
     them (v0.2.59: the site zip carries the alley alone) */
  MARK: /<title>Place of Sands<\/title>[\s\S]{0,600}from-kcl/,
  go(url) { location.assign(url); }
};
/* where the tab goes: Place of Sands' page with its flag (posGo), and so what the prefetch asks for (posPrefetch) */
const posUrl = () => new URL(LINK.PAGE + LINK.FLAG, location.href).href;

/* ?ride=in&day=d, read once at boot and taken off the address (the rest of it kept) */
export function linkRead() {
  let q = null;
  try { q = new URLSearchParams(location.search); } catch (e) { return LINK; }
  if (q.get('ride') !== 'in') return LINK;
  LINK.rideIn = true;
  const d = parseFloat(q.get('day'));
  LINK.day = isFinite(d) ? Math.max(0, Math.min(1, d)) : null;
  q.delete('ride'); q.delete('day');
  const rest = q.toString();
  try { history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash); } catch (e) {}
  return LINK;
}

/* the page (at the address the tab will go to) and the two files it loads, into the browser's cache; ready once the page
   has answered with Place of Sands */
export function posPrefetch() {
  if (LINK.pos === 'loading' || LINK.pos === 'ready') return;
  LINK.pos = 'loading';
  let base, url;
  try { base = new URL(LINK.PAGE, location.href); url = posUrl(); } catch (e) { LINK.pos = 'failed'; return; }
  fetch(url, { credentials: 'same-origin' })
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error('status ' + r.status))))
    .then((t) => {
      if (!LINK.MARK.test(t)) { LINK.pos = 'failed'; return; }
      LINK.pos = 'ready';
      for (const f of ['three.min.js', 'strand-bill.js']) fetch(new URL(f, base).href, { credentials: 'same-origin' }).catch(() => {});
    })
    .catch(() => { LINK.pos = 'failed'; });
}

/* Place of Sands' boot veil, copied (its gradient, its glint where it starts): fades over the picture in `s` seconds,
   at once for 0, away for a negative */
export function posVeil(s) {
  let v = document.getElementById('posVeil');
  if (!v) {
    v = document.createElement('div'); v.id = 'posVeil'; v.setAttribute('aria-hidden', 'true');
    v.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;overflow:hidden;opacity:0;'
      + 'background:linear-gradient(180deg,#A9CFDD 0%,#C9E0E2 34%,#EADFC8 58%,#E4D2AC 74%,#D7C29A 100%)';
    const i = document.createElement('i');
    i.style.cssText = 'position:absolute;left:-45%;top:30%;width:70%;height:22%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,250,236,.75),rgba(255,250,236,0))';
    v.appendChild(i); document.body.appendChild(v);
  }
  if (s < 0) { v.style.transition = 'none'; v.style.opacity = '0'; LINK.veiled = false; return v; }
  v.style.transition = s > 0 ? `opacity ${s}s ease` : 'none';
  void v.offsetWidth;
  v.style.opacity = '1'; LINK.veiled = true;
  return v;
}

/* the evening is over and saved (the caller's): Place of Sands' sky over the picture, and the tab goes */
export function posGo() {
  if (!LINK.veiled) posVeil(0);
  LINK.left = true;
  let url;
  try { url = posUrl(); } catch (e) { return false; }
  LINK.go(url);
  return true;
}
