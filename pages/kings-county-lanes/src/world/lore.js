/* ---------- content: the alley, the people in it, the realms behind lane five ----------
   Everything the game says lives here, so the writing can be changed without touching a system. {n} is the player. */

export const ALLEY = {
  name: 'Kings County Lanes', sub: 'Brooklyn · since whenever · shoes required',
  intro: ['Kings County Lanes. Five lanes, a counter, a cabinet that eats quarters.', 'Lane five has a situation. Ask the Curator.'],
};

/* the Museum Multiverse came through the masking unit on lane five; each realm comes back under its own rule (TRIALS) */
export const REALMS = [
  { id: 'dark', title: 'Fallen into Darkness', hue: 0x4A2C4F, line: 'The first realm went dark when the unit cracked. A strike in the dark lights it.' },
  { id: 'astral', title: 'The Art of Astral Manipulation', hue: 0x3F8F86, line: 'Pins hang a little longer in the air here. Nobody can explain it.' },
  { id: 'lost', title: 'Gathering of the Lost', hue: 0xD2662B, line: 'Everyone who ever left a 7-10 open is in there, still arguing.' },
  { id: 'light', title: 'Rebirth of the Light', hue: 0xE3A93C, line: 'The last one. Set it back and the Museum is whole again.' },
];

/* lane five, one realm at a time: a few balls under the realm's own rule, the Curator says what it is. leaves are
   the split racks the Lost trial sets, in order, with a word of advice for each */
export const TRIALS = {
  dark: { rule: 'Lights out · a strike', balls: 3, need: 1,
    say: 'The lights went with this one. Bowl by the glow. One strike and it comes back.',
    win: 'The lights come up. Darkness is back in its frame, where it belongs.', lose: 'The dark keeps it for now. It is not going anywhere. Neither am I.' },
  astral: { rule: 'Pins float · two strikes', balls: 4, need: 2,
    say: 'In this one the pins hang in the air. Two strikes inside four balls and it comes down.',
    win: 'They came down slow and they stayed down. Two of four.', lose: 'They floated off. They always drift back. Go again.' },
  lost: { rule: 'Pick up a split', balls: 3, need: 1,
    leaves: [{ pins: [3, 10], tip: 'The 3-10. Third arrow, straight: clip the 3 on its left and it takes the 10.' }, { pins: [2, 7], tip: 'The 2-7. Fourth arrow, straight: clip the 2 on its right and it falls into the 7.' }, { pins: [5, 10], tip: 'The five-ten. Board 22, straight and firm: catch the 5 on its left so it slides across.' }],
    say: 'Everyone who ever left a split open is in this one, still arguing. Pick one up and they go quiet.',
    win: 'Quiet in there now. Three of four.', lose: 'Still arguing. Bring another ball.' },
  light: { rule: 'A turkey inside six', balls: 6, need: 3,
    say: 'The last one. Three strikes in a row inside six balls, and the Museum is whole.',
    win: 'Rebirth of the Light. The Museum is whole, and it was you.', lose: 'The light flickered and went. Six more balls whenever you are ready.' },
};

export const TROPHIES = [
  { id: 'dla', art: '👁', kicker: 'Trophy case · 2016', title: "Don't Look Away", body: 'The studio\'s first VR title: a hallway, a thing in it, and the one rule in the name. Three hundred thousand people downloaded it and most of them looked away.' },
  { id: 'mm', art: '🏛', kicker: 'Trophy case · Webby honoree · W3 award', title: 'Museum Multiverse VR', body: 'Walk into the paintings. The flagship, built for Quest, localized for Korea, and the reason lane five is the way it is.' },
  { id: 'utica', art: '🚇', kicker: 'Trophy case · Horizon Worlds', title: 'Welcome to Utica Ave', body: 'A Brooklyn street and its subway, rebuilt for people who have never stood on either. The B46 does not stop for you there either.' },
  { id: 'sands', art: '🌅', kicker: 'Trophy case · 2026', title: 'Place of Sands', body: 'One block of Far Rockaway at the end of the A, eight pieces of sea glass, the sun on its way down. This alley is built on what that block taught us.' },
  { id: 'dollar', art: '🥊', kicker: 'Trophy case · in development', title: 'Dollar Fighter', body: 'A bodega brawler. The trophy is a placeholder; the game is not.' },
];

/* the people. k: counter | bowler | kid | curator | regular */
/* Miss Pearl's line from Place of Sands: one of her bubbles, and the line her dialog closes on (npcTalk) */
const PEARL_HOME = 'Mornings I feed my board of directors on the boardwalk. Nights I hand out shoes. Nobody listens and everybody comes back.';
export const CAST = [
  { id: 'pearl', n: 'Miss Pearl', r: 'The counter', k: 'counter', x: -8.2, z: -7.6, yaw: 0, skin: 0x5C3A26, shirt: 0x7A2E2E, pants: 0x2B1B33, hair: 0xBDB3A8,
    body: 'w_bob', look: { skin: 0x6E4129, hair: 'gray', hc: 0xDDD9D0, shirt: 0x7B5BA6, pants: 0x7B5BA6, shoes: 0xE9E7E1, elder: true, sleeves: 'long', skirt: 0x7B5BA6 },
    talk: ['Size? Never mind. Take these. Do not take the shoes off the carpet, {n}.', 'Lane five is open. Lane five is always open. Nobody wants it.', 'The jukebox takes a tap. The cabinet takes quarters and your afternoon.',
      PEARL_HOME],
    close: PEARL_HOME,
    shoes: ['Shoes are on the counter. They squeak. That is the point of them.', 'Bring them back or I keep your sneakers.'] },
  { id: 'dez', n: 'Dez', r: 'League, Tuesdays', k: 'bowler', x: -1.6, z: -5.6, yaw: Math.PI, skin: 0x8A5A3C, shirt: 0x3F5D3A, pants: 0x33506E, hair: 0x1E1612,
    body: 'm_shirt', look: { skin: 0x55301E, hair: 'fade', hc: 0x0F0D0C, shirt: 0xFFB347, shirt2: 0xFF7A1A, pants: 0x26282C, shoes: 0xE9E7E1 },
    talk: ['Oil runs out about forty feet down. That is where your ball starts talking. Let it hook late.', 'Pull it back easy, let it go through the green. The green is the whole game, {n}.', 'Hit the pocket from the wrong side and it is a Brooklyn. In this building that is a compliment.',
      "Days, I sweep at Sonny's out in Rockaway. Tuesdays, I'm here. Same job, really. You watch the line."] },
  { id: 'kiara', n: 'Kiara', r: 'The cabinet', k: 'kid', x: 9.4, z: -7.4, yaw: Math.PI / 2, skin: 0xC98B62, shirt: 0xE3A93C, pants: 0x2B1B33, hair: 0x1E1612,
    body: 'w_pony', look: { skin: 0xC98B62, hair: 'pony', hc: 0x1E1612, shirt: 0xE3A93C, pants: 0x2B1B33, shoes: 0xE9E7E1, shorts: true, kid: true, hat: 'capback', hatc: 0x1F7F8C },
    talk: ['The cabinet eats quarters and gives back nothing. Like the G train.', 'I had the high score until the power went out. The power goes out a lot.', 'If you get three strikes in a row the whole room does the thing. You will see.'] },
  { id: 'curator', n: 'The Curator', r: 'Museum Multiverse', k: 'curator', x: 7.6, z: -1.2, yaw: Math.PI * 0.75, skin: 0xF2E6CF, shirt: 0x4A2C4F, pants: 0x241728, hair: 0x57E6C9,
    body: 'm_coat', look: { skin: 0xF2E6CF, hair: 'short', hc: 0x57E6C9, shirt: 0x4A2C4F, pants: 0x241728, shoes: 0xE9E7E1, sleeves: 'long' },
    talk: ['The masking unit on lane five opened onto the Museum. Four realms fell out of their frames.', 'Each one comes back its own way. Bowl lane five and I will tell you the rule. I have been here since Tuesday.', 'Do not look directly into the pit. Or do. It is your evening, {n}.'],
    later: ['{k} of four. The Museum is almost whole.', 'Lane five. The next realm is waiting, and so am I.'],
    done: ['Four of four. The Museum is whole again, and it was you. Bowl for fun now. Nobody has ever done that here.'] },
  { id: 'mo', n: 'Mo', r: 'Regular', k: 'regular', x: 3.8, z: -6.2, yaw: Math.PI, skin: 0x8A5A3C, shirt: 0xD2662B, pants: 0x3D2A47, hair: 0x1E1612,
    body: 'm_vest', look: { skin: 0x8A5A3C, hair: 'short', hc: 0x1E1612, shirt: 0xD2662B, pants: 0x3D2A47, shoes: 0xE9E7E1 },
    talk: ['I have bowled here since the carpet was a different carpet.', 'A gutter ball is a ball that explored. Nobody put that on a trophy, though.', 'Ask Pearl for the house ball. The purple one. It has opinions.',
      'On the House 15, hook it left: a full hook starts on board 7, half a hook on 12. Straight, 15. The purple one, half a hook from 5. It leans the rest of the way.'] },
];

/* what the alley says about a ball, by what it was. Picked at random; {n} the player, {pins} the count.
   A line that names a pin, a count or what comes next is a pair, [line, fits]: lineFor says it only about a ball it is
   true of. c is what outcomes.js knows of the ball: up (the pins left standing, by number), down (how many this ball
   took), corner (the ringing pin), by (the messenger), nextFrame (the frame is over and another follows) */
export const LINES = {
  strike: ['That is the whole deck.', 'Nothing left to talk to.', 'The pins have been informed.', 'Clean. Loud. Brooklyn.'],
  brooklyn: ['Wrong side of the headpin. Right borough.', 'Came in through the side door and took everything.', 'That is a Brooklyn, and in this building it counts double. (It does not count double.)'],
  turkey: ['Three in a row. The room does the thing.', 'The lights are for you.'],
  spare: ['Picked it up. Clean.', 'Second ball did its job.', 'Spare. Pearl nods, once.'],
  splitmade: ['You picked up a split. Dez just stood up.', 'That was not supposed to be possible on this carpet.'],
  split: ['That is a split. The pins are looking at each other.', 'Daylight between them. Breathe.', ['The 7 and the 10 are not speaking.', (c) => c.up.includes(7) && c.up.includes(10)]],
  gutter: ['The ball went to look at the gutter.', 'It happens. Not to Dez, but it happens.', 'The pins did not even flinch.', 'A ball with other plans.'],
  open: ['Some stayed up.', 'Those pins have families.', ['Next frame.', (c) => c.nextFrame]],
  miss: ['Nothing. The pins wave.', 'A whole lane and the ball found the empty part.'],
  few: [['One pin. It was the loneliest one.', (c) => c.down === 1], 'A nibble.'],
  nine: ['Nine. The one left is smiling.', 'The tenth pin has seen things.'],
  ringing: ['Pocket, and the corner stayed up. That is bowling.', 'It wobbled. It thought about it. It stayed.', ['The ten pin is not impressed by your pocket.', (c) => c.corner === 10]],
  messenger: [['The 2 pin took the long way round. Delivered.', (c) => c.by === 2], 'A pin crossed the whole deck to finish the job.', 'Messenger. The Post Office could learn something.'],
  perfect: ['Dead on the green.'],
  focus: ['Focus throw. The room goes quiet.'],
  /* Dez, when the oil on your line has worn */
  /* when the Boardwalk 13 is on the player's rack but not in hand: the one moment the game says to change ball */
  dryBoardwalk: ['Dez: "Your line is drying out. The Boardwalk 13 does not care. Grab it off the rack."', 'Dez: "Heads are burning up where you throw. That sand ball, the Boardwalk, rides whatever oil is left. Try it."'],
  dry: ['Dez: "Your line is drying out. Same ball hooks sooner now. Move left a board."', 'Dez: "The heads are burning up where you throw. Go left, find some oil."', 'Dez: "Ball is reading early. That is the oil leaving, not you. Move in."'],
};
/* one small goal a game; three done and Pearl hands over the boardwalk ball */
export const CHALLENGES = [
  { id: 'double', text: 'Two strikes in a row' },
  { id: 'spares3', text: 'Pick up three spares' },
  { id: 'clean', text: 'No gutters all game' },
  { id: 'pocket5', text: 'Five first balls in the pocket' },
  { id: 'break120', text: 'Break 120' },
  { id: 'brooklyn', text: 'A Brooklyn strike' },
  { id: 'nineup', text: 'Nine or better on five first balls' },
];
/* pass the phone: what the end of a game says about who won */
export const RIVALS = {
  win: ['Bowler {k} takes it.', 'Bowler {k}. Write it on the board.', 'Bowler {k} gets the good seat.'],
  tie: ['A tie. Nobody goes home.', 'Dead even. Pearl calls it a draw.'],
  line: ['Loser racks the shoes.', 'Mo saw the whole thing and has notes.', 'Same lane, same oil, different evenings.', 'Rematch is free. The shoes are not.'],
};
export const SPLIT_NAMES = { '7-10': 'the goal posts', '4-6-7-10': 'the big four', '4-6-7-9-10': 'the Greek church', '4-6': 'the four-six', '8-10': 'the eight-ten', '7-9': 'the seven-nine', '5-7': 'the woolworth', '5-10': 'the five-ten', '2-7': 'a baby split', '3-10': 'a baby split', '4-10': 'the four-ten', '6-7': 'the six-seven' };

export function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
/* a line about a ball: one of its kind's, among those that are true of it (LINES, above) */
export function lineFor(kind, c) { return pick(LINES[kind].filter((l) => typeof l === 'string' || l[1](c)).map((l) => (typeof l === 'string' ? l : l[0]))); }
/* the line under a solo game's score, one of these. Mo keeps his opinion to himself from 250 up: the title over it
   has just said he has stopped talking (match.js titleFor) */
export function endLines(score, realms) {
  const a = ['Shoes back on the counter, please.', realms < 4 ? 'Lane five is still open.' : 'The Curator is bowling for fun now.'];
  if (score < 250) a.push('Mo says that was a learning game.');
  return a;
}
export function fill(s, name, extra) { return s.replace(/\{n\}/g, name || 'bowler').replace(/\{k\}/g, extra != null ? extra : ''); }
