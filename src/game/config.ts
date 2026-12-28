// Tuning: every number that shapes a round, in one place.

export const ROUND = 30;            // seconds per round
export const WARN = 5;              // last seconds: the timer turns red and the grace bar pulses red
export const STEP = 650, GO = 500;  // countdown: ms per number, ms on "Sfințește!"

// shaking and tapping
export const SHAKE_ON = 12;         // m/s² of acceleration that counts as a flick
export const SHAKE_OFF = 6;         // must drop below this before the next flick counts
export const MIN_GAP = 110;         // ms between two flicks from the sensor
export const HAR_TAP = 7;           // % of the grace bar per tap or click
export const HAR_SHAKE: [number, number] = [6, 11];   // % per flick: soft flick .. hard flick
export const ZEAL_WINDOW = 1200;    // ms window for the shaking rhythm (makes the chant swell)
export const ZEAL_FULL = 6;         // shakes in that window for the full swell

// jokes
export const IDLE = 3000;           // ms without a shake or tap before a devil peeks in to taunt you
export const TAUNT_SWAP = 4500;     // ms before the devil tries another line, if you still do nothing
export const MENU_IDLE = 12000;     // ms of nothing on the menu before the devil peeks in there too (lurk.ts)
export const MENU_SWAP = 6000;      // ms before his next, ruder line on the menu
export const MIRACLE_CHANCE = .4;   // share of rounds with a golden-leaf miracle
export const MIRACLE_LEN = 3000;    // ms of double grace
export const FORCE_MIRACLE = /[?&]miracle\b/.test(location.search);   // add ?miracle to the address to see it every round
export const ROW = 5;               // every 5th round in a row, the countdown has a word about your arm (play.row)
export const ROW_GAP = 120000;      // ms after a round ends before the next one no longer counts as in a row
export const BABEL = 4;             // language changes within BABEL_IN ms that bring the tower of Babel (lang.babel)
export const BABEL_IN = 20000;
export const PAUSE_LONG = 20000;    // ms of pause before the devils make themselves at home (pause.long)
export const PAUSE_NEXT = 15000;    // ms before each next line of it

// the results screen's line about the score (end.verdicts in the locale files): each band and the fewest
// demons it starts at. A fast tapper gets about 14 a round, hard shaking about 18. A few scores have a
// line of their own instead (end.numbers: 1, 7, 13).
export const VERDICTS: [string, number][] = [['none', 0], ['weak', 1], ['fair', 5], ['strong', 12], ['holy', 20]];

// shaking or tapping too hard: a church lady tells you to go easy (play.tooHard in the locale files).
// Each shake counts its strength (0 soft .. 1 hard), each tap .5; when the last ZEAL_WINDOW adds up to
// FURY (9 taps, or 5 very hard flicks), her line comes. Never during the miracle, where more is better.
export const FURY = 4.5;
export const FURY_GAP = 8000;       // ms of round time before she says something again
export const FURY_LEN = 2600;       // ms her line stays up

// imps: the little devils around the basil (imps.ts)
export const IMPS: [number, number] = [3, 5];         // how many: when you shake gently .. hard
export const IMP_HP = 2;            // splashes an imp takes before it goes up in smoke (some take one; the miracle kills at once)
export const CRY_CHANCE = .35;      // share of dying imps that shout a last word (play.cries)

// the boss (boss.ts)
export const BOSS_EVERY = 10;       // every 10th round the devils' boss comes himself (boss.* in the locale files)
export const BOSS_HP = 60;          // splashes it takes to drive him out
export const BOSS_BONUS = 10;       // demons he counts for when driven out
export const FORCE_BOSS = /[?&]boss\b/.test(location.search);   // add ?boss to the address to meet him every round

// ranks: 40, named in rank.names in locales/*.json. The app has 30: the web version adds ten funny ones.
export const RANKS = 40;
// Demons needed to leave rank r (1-based): rank 5 needs 70, rank 6 needs 80, as in the app.
export const need = (r: number) => 10 * (r + 2);

export const KEY = 'busuioc-3000-v1';   // localStorage key of the saved progress
