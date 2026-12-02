/* ---------- the ball's trip home: which ball, and which trip ----------
   One ball in every thirty, the set follows the ball under the lanes (trip.js and the four trips). This is the count:
   balls go by in blocks of TRIP_EVERY, each block has one trip ball at a place picked when the block begins, and two
   places are never less than TRIP_GAP balls apart, so a trip can neither come twice running nor stay away for a
   hundred balls. The four trips play in a shuffled order before one comes round again.
   Nothing in here knows about the game: the player keeps the state in the save and hands in the dice. */
export const TRIP_EVERY = 30, TRIP_GAP = 10;
export const TRIP_IDS = ['takeanumber', 'servicechange', 'deepstorage', 'breakroom'];
export const isTrip = (id) => TRIP_IDS.indexOf(id) >= 0;

/* the state as the save has it, repaired in place where it is not one (a save from before the trips, or a damaged
   one): n balls counted in this block, at the trip's place in it (1 to TRIP_EVERY; a save with none gets one at
   least TRIP_GAP balls in, so nobody's first ball of all is a trip), owed (a trip is waiting to play), bag the trips
   still to play this round (the next one last), last the one that played most recently */
export function tripInit(s, rnd) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
  const int = (v) => (typeof v === 'number' && isFinite(v) ? Math.floor(v) : -1);
  const n = int(s.n), at = int(s.at);
  s.n = n >= 0 && n < TRIP_EVERY ? n : 0;
  s.at = at >= 1 && at <= TRIP_EVERY ? at : TRIP_GAP + Math.floor(rnd() * (TRIP_EVERY - TRIP_GAP + 1));      /* a save with no place yet: not in its first frame */
  s.owed = s.owed === true;
  s.bag = Array.isArray(s.bag) ? s.bag.filter((id, i, a) => isTrip(id) && a.indexOf(id) === i) : [];
  s.last = isTrip(s.last) ? s.last : null;
  return s;
}

/* one more ball: true when a trip is owed on it (and it stays owed until one plays) */
export function tripCount(s, rnd) {
  s.n += 1;
  if (s.n === s.at) s.owed = true;
  if (s.n >= TRIP_EVERY) {                                   /* the next block: its place at least TRIP_GAP balls after this one's */
    const min = Math.max(1, TRIP_GAP - (TRIP_EVERY - s.at));
    s.n = 0; s.at = min + Math.floor(rnd() * (TRIP_EVERY - min + 1));
  }
  return s.owed;
}

/* the trip to play now: the top of the bag, which is refilled and shuffled when it is empty, the one that played
   last never first out of a new bag. It stays in the bag until it has played */
export function tripPick(s, rnd) {
  if (!s.bag.length) {
    const bag = TRIP_IDS.slice();
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), x = bag[i]; bag[i] = bag[j]; bag[j] = x; }
    if (bag.length > 1 && bag[bag.length - 1] === s.last) { const x = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = x; }
    s.bag = bag;
  }
  return s.bag[s.bag.length - 1];
}

/* it played */
export function tripPlayed(s, id) {
  const i = s.bag.indexOf(id);
  if (i >= 0) s.bag.splice(i, 1);
  if (isTrip(id)) s.last = id;
  s.owed = false;
}
