/* ============================================================================
   RAT CITY — src/config.js
   Every tunable number in the game lives here. The sim reads from CONFIG and
   nothing else, so balance passes never touch logic. Numbers come from the GDD
   v1.0 (Aug 29, 2026); anything marked TEMP is a prototype guess awaiting
   playtest and is not a locked design decision.
   ========================================================================== */

const CONFIG = {
  VIEW: { W: 390, H: 844 }, // design viewport, logical px, fixed portrait

  // World units: x = left/right on screen, z = far (top of screen, negative)
  // to near (bottom of screen, positive). y = up.
  BOARD: {
    halfW: 4.0,     // visible half-width of the board
    edge: 4.35,     // |x| at which a dragged bag counts as escaped
    spawnZ: -9.0,   // sewer line at the top of the screen
    gutterZ: 3.55,  // tokens roll here and stop
    curbZ: 3.2,     // black curb line
  },

  // Three fixed bag piles across the curb (GDD §3)
  // where dawn bags wait until the player places them (bait placement — fun pass #1)
  HAND: { x: 0, z: 4.15 },
  PILE_CAP: 6,                 // a curb pile only stacks so high — wealth past this must spread or be binned
  RECOVER: { radius: 0.95, bossRadius: 1.7 },   // tap a thief (or the bag behind him) and he drops it; the king takes a fight

  PILES: [
    { id: 'stoop',   label: 'stoop',   x: -2.55, z: 2.35 },
    { id: 'center',  label: 'curb',    x:  0.0,  z: 2.65 },
    { id: 'hydrant', label: 'hydrant', x:  2.55, z: 2.35 },
  ],

  // Four fixed build slots, mirrored spacing (GDD §4)
  SLOTS: [
    { id: 'stoopRail',   label: 'stoop rail',  x: -2.95, z:  0.35 },
    { id: 'hydrant',     label: 'hydrant',     x:  2.95, z:  0.35 },
    { id: 'lamppost',    label: 'lamppost',    x: -1.65, z: -3.3  },
    { id: 'scaffolding', label: 'scaffolding', x:  1.65, z: -3.3  },
  ],

  // Rat entries. `from` = first night this entry is open (GDD §5)
  SPAWNS: [
    { id: 'leftGrate',  x: -3.0, z: -9.0, from: 1 },
    { id: 'rightAlley', x:  3.1, z: -9.3, from: 1 },
    { id: 'manhole',    x:  0.0, z: -7.9, from: 6 }, // rattles during night 5
  ],

  ECON: {
    startBags: 4,
    dawnBags: 3,
    sellRate: 0.5,     // rounded down
    centerBias: 0.45,  // TEMP — playtest question #1
  },

  TOWERS: {
    cat:  { cost: 2, l2: 4, radius: 2.2, l2Radius: 3.3, dmg: 1, period: 0.8 },
    trap: { cost: 1, l2: 2, radius: 0.8, dmg: 2, cooldown: 8, l2Cooldown: 4, rearmCost: 1 },
    bin:  { cost: 3, l2: 4, cap: 4, l2Cap: 7 },
  },
  UNLOCKS: { cat: 1, trap: 2, bin: 4 },
  CAT_NAMES: ['Mango', 'Cheeto', 'Biscuit', 'Ash'],

  RATS: {
    scout: { hp: 1,  speed: 2.5,  carry: 1, grabTime: 0.55, target: 'nearest', size: 1.0 },
    fat:   { hp: 3,  speed: 1.35, carry: 2, grabTime: 1.0,  target: 'richest', size: 1.5, tokenOnHit: 0.3 },
    boss:  { hp: 48, speed: 0.8,  carry: 3, grabTime: 2.0,  target: 'richest', size: 2.6,
             enrageAt: 0.5, enrageSpeed: 1.6, tokenPerHp: 6, returnDelay: 4,    // 48 hp = eight slices of six
             stalk: 12, stalkAgain: 6,   // beat 1: stalks the pile before grabbing (TEMP durations)
             grip: 6, stagger: 0.09 },   // he doesn't drop it on one tap: tug-of-war, `grip` taps a bag, each tap checks his stride (0 = untouchable)
  },
  DRAG_FACTOR: 0.4,   // dragging speed as a fraction of walk speed
  FLEE_FACTOR: 1.3,

  // Night-by-night curve (GDD §7). Index = night number. The wave SIZE is always
  // base + half your liquid bags (locked); `beats` is only its rhythm.
  //   win    seconds the wave takes to pour out, after the 3s of silence
  //   beats  [when (0..1 of win), share of the wave, door]
  //          doors: L grate, R alley, C manhole; several letters = take turns; L/R swap sides at random each night
  //   Rats that came for YOUR trash join the last beats: greed arrives last and loudest.
  //   fat    how many of the wave are fat rats (they bring up the rear of the biggest beats)
  //   pace   rats get bolder as the week goes on
  //   len    only matters on the quiet night and the boss night; the rest end when they are over
  // Tuned against six one-thumb players, test/feel.js: a cat swats every 0.8s, so a beat of 4 never
  // touches a bag, 5-7 get caught mid-drag, and 8+ need your thumb.
  NIGHTS: [
    null,
    { len: 20, win: 8,  base: 3,  fat: 0, pace: 0.92, beats: [[0, 1, 'L'], [0.5, 1, 'R'], [1, 1, 'L']], thief: true },        // the lesson
    { len: 20, win: 7,  base: 5,  fat: 0, pace: 1.00, beats: [[0, 2, 'L'], [1, 2, 'R']] },                                      // both sides now
    { len: 24, win: 8,  base: 8,  fat: 1, pace: 1.03, beats: [[0, 3, 'L'], [1, 4, 'R']] },                                      // the big one is slow. he takes two.
    { len: 24, win: 8,  base: 10, fat: 2, pace: 1.08, beats: [[0, 3, 'R'], [1, 6, 'L']] },                                      // first real rush
    { len: 28, win: 12, base: 12, fat: 2, pace: 1.12, beats: [[0, 4, 'L'], [1, 8, 'R']], rattle: true },                        // something under the street
    { len: 30, win: 13, base: 18, fat: 4, pace: 1.21, beats: [[0, 3, 'L'], [0.45, 4, 'R'], [1, 11, 'C']] },                     // that was it
    { len: 34, win: 15, base: 24, fat: 6, pace: 1.31, beats: [[0, 8, 'L'], [0.45, 2, 'C'], [1, 13, 'R']] },                     // pincer
    { len: 38, win: 18, base: 29, fat: 8, pace: 1.41, beats: [[0, 4, 'C'], [0.42, 9, 'L'], [1, 15, 'R']] },                     // the flood
    { len: 30, win: 17, base: 6,  fat: 2, pace: 1.15, beats: [[0, 1, 'L'], [0.35, 1, 'R'], [0.65, 1, 'C'], [1, 3, 'LRC']], quiet: true },
    { len: 90, base: 0, fat: 0, pace: 1.28, boss: true },
  ],
  TRUCK_NIGHTS: [3, 6, 9],

  INFEST: { perBag: 12, marked: 50, storm: 100, markedMult: 1.25 },

  TOKENS: {
    onBagHit: 0.3, onDeath: 0.30, cap: 10, life: 4.0,   // enough coins in a night for the scale to actually climb
    tapRadius: 0.85, bossBurst: 12,
    scale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26], // pentatonic semitone ladder
  },

  TIMING: {
    silence: 3.0,      // seconds of near-silence after NIGHTFALL before rats
    pulseGap: 0.24,    // seconds between rats inside a beat
    resolveCap: 20,    // seconds past nightLen before the sun sends everyone home
    sweep: 0.5,        // once the street is empty and the last coin is gone, the night is over: no dead air
    encore: 5.0,       // after the king drops, seconds to sweep up what he dropped
    quietBeat: 1.3,    // held beat after wave clear
    truckDur: 3.8,
    bagsLand: 0.8,
    stormDur: 2.6,
  },
  BOSS_PULSES: { first: 8, every: 11, scouts: 5, extraAt: 5, fatEvery: 2 },   // flankers; every second bunch brings a fat one
  VICTORY_BONUS: 20,
  TAP: { slot: 0.95, pile: 0.95 },
  SIM_HZ: 60,
};

// Five design tokens (GDD §9). Danger red is for danger only.
const PALETTE = {
  bagYellow: '#F2C14E',
  ratPlum: '#6B4E71',
  ratPlumDeep: '#4A3350',
  towerTeal: '#2A9D8F',
  towerTealL2: '#3FC4B3',
  boneWhite: '#F4F1EA',
  dangerRed: '#E63946',
  ink: '#000000',
};

// Voice (GDD §11). LOCKED lines are verbatim from the GDD. Teach lines: five words or fewer, said once.
// Everything else just says what happened or what to do, the way you'd say it out loud.
const COPY = {
  title: 'The rats want what you want: more.',                         // LOCKED
  tokens: 'Exact fare for a train that no longer runs.',                // LOCKED
  marked: "the first bag was enough. it's never enough now.",           // LOCKED (they wrote it on the wall themselves: tools/draw/sign.py)
  theft: name => `They got past ${name}.`,                               // LOCKED format
  teachTrash: 'more trash, more rats.',                                  // LOCKED
  teachTap: 'TAP.',                                                      // LOCKED
  // teach lines
  teachPlace: 'drop trash at an arrow.',                                 // day 1, bags in hand
  teachHire: 'now place a cat.',                                         // day 1, trash is down
  teachCat: 'place a cat first.',                                        // nightfall pressed on an empty board, once
  teachDropFirst: 'drop your trash first.',                              // nightfall pressed with bags in hand
  teachThief: 'tap the thief.',                                          // the first theft, until you have stopped one
  teachTug: 'TAP. TAP. TAP.',                                            // night 10: the night-1 word comes back bigger
  teachRearm: 'tap to reset. one bag.',                                  // first sprung trap you could pay for
  teachBinHand: 'drop trash in the bin.',                                // first bin, bags in hand
  teachBinPile: 'tap trash to bin it.',                                  // first bin, bags on the curb
  teachTruck: 'curb bags get banked tonight.',                           // first pickup eve
  teachEve: "binned bags don't get banked.",                             // pickup eve with bags still in the bin
  pileFull: 'full. pick another pile.',
  // news
  unlock: { trap: 'New: snap trap, 1 bag', bin: 'New: bin, 3 bags' },
  binNote: 'Safe from rats. Not banked.',                                // first stash
  theftNoCat: 'They got a bag.',
  nearMiss: name => `${name} got it back.`,
  brink: "One more bag and it's over.",
  cellar: 'Something in the cellar.',                                    // night 5: the doors rattle
  sunup: "Sun's up.",
  clear: (n, lost) => `Night ${n}. ${lost ? `Lost ${lost} bag${lost > 1 ? 's' : ''}.` : 'Nothing lost.'}`,
  banked: n => `${n} bag${n > 1 ? 's' : ''} banked.`,
  truckEmpty: 'Empty curb. Nothing banked.',
  boss: 'Pizza Rat', bossBack: "He's back.", bossMad: 'Half dead, and faster.', bossDown: 'He dropped everything. Grab it.',
  // the score card
  victory: ['You kept', 'the block.'], loss: 'they took the block.', restart: 'Play again',
  epiStormBin: 'the bin survived. nothing else did.',                    // voice-locked epitaphs: the card reads your run back
  epiStorm: 'the block belongs to them now.',
  epiPerfect: 'not one bag. not one.',
  epiBin: n => `the bin kept ${n}. the truck kept score.`,
  epiRich: 'you fed the truck well.',
  epiWin: 'the curb is clear. for now.',
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CONFIG, PALETTE, COPY };
}
