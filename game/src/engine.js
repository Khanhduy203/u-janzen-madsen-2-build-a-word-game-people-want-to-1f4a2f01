// engine.js — The Letter Tax rules: rack, tax, scoring, win and lose. No DOM in here.

import { SEED_RACKS, LETTER_POINTS, DEAL_WEIGHTS, WORD_BANK } from './words.js';

export const RACK_SIZE = 9;
export const MAX_TURNS = 10;
export const TARGET_SCORE = 190;
export const HINT_COST = 15;
const VOWELS = 'AEIOU';

// Small seeded generator so a shared ?seed= link deals the same game to everyone.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x9e3779b9) >>> 0;
    let z = state;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return ((z ^ (z >>> 16)) >>> 0) / 4294967296;
  };
}

function shuffled(letters, rng) {
  const tiles = [...letters];
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

export function newGame(seed) {
  const rng = makeRng(seed);
  const seedWord = SEED_RACKS[Math.floor(rng() * SEED_RACKS.length)];
  return {
    seed,
    rng,
    seedWord,
    rack: shuffled(seedWord, rng),
    taxed: [],        // letter types the Taxman has confiscated for good
    ledger: [],       // { word, points, taxedLetter } or { word: null } for a fresh-rack pass
    score: 0,
    turnsUsed: 0,
    over: false,
    won: false,
    message: 'Build a word from the rack. Mind the tax!',
    lastTaxed: null,
  };
}

export function letterPoints(letter) {
  return LETTER_POINTS[letter] || 1;
}

// Tile values, plus a length bonus, plus a jackpot for using seven or more tiles.
export function scoreWord(word) {
  let points = 0;
  for (const letter of word) points += letterPoints(letter);
  points += (word.length - 3) * 4;
  if (word.length >= 7) points += 15;
  if (word.length === RACK_SIZE) points += 25;
  return points;
}

function countLetters(letters) {
  const counts = {};
  for (const letter of letters) counts[letter] = (counts[letter] || 0) + 1;
  return counts;
}

export function canBuild(word, rack) {
  const have = countLetters(rack);
  for (const letter of word) {
    if (!have[letter]) return false;
    have[letter] -= 1;
  }
  return true;
}

// Why a word cannot be played, or null when it can. The UI shows this verbatim.
export function wordProblem(game, word) {
  if (game.over) return 'The game is over — play again!';
  if (word.length < 3) return 'Words need at least 3 letters.';
  if (!canBuild(word, game.rack)) return 'Those letters are not all in your rack.';
  if (game.ledger.some((entry) => entry.word === word)) return 'Already in the ledger — no repeats.';
  if (!WORD_BANK.has(word)) return 'Not in the word bank. Try another.';
  return null;
}

function dealLetter(game) {
  const banned = new Set(game.taxed);
  let total = 0;
  for (const [letter, weight] of Object.entries(DEAL_WEIGHTS)) {
    if (!banned.has(letter)) total += weight;
  }
  let roll = game.rng() * total;
  for (const [letter, weight] of Object.entries(DEAL_WEIGHTS)) {
    if (banned.has(letter)) continue;
    roll -= weight;
    if (roll <= 0) return letter;
  }
  return 'E';
}

// Refill to a full rack, keeping at least two vowels so the game never starves.
function refillRack(game) {
  while (game.rack.length < RACK_SIZE) game.rack.push(dealLetter(game));
  let vowels = game.rack.filter((letter) => VOWELS.includes(letter)).length;
  for (let i = 0; i < game.rack.length && vowels < 2; i++) {
    if (!VOWELS.includes(game.rack[i])) {
      const fresh = [...VOWELS].filter((v) => !game.taxed.includes(v));
      if (!fresh.length) break;
      game.rack[i] = fresh[Math.floor(game.rng() * fresh.length)];
      vowels += 1;
    }
  }
  game.rack = shuffled(game.rack, game.rng);
}

function finishTurn(game) {
  game.turnsUsed += 1;
  if (game.score >= TARGET_SCORE) {
    game.over = true;
    game.won = true;
    game.message = 'You beat the Taxman!';
  } else if (game.turnsUsed >= MAX_TURNS) {
    game.over = true;
    game.won = false;
    game.message = 'The Taxman keeps the difference.';
  }
}

// Play a word: score it, then the Taxman confiscates its first letter type for the rest
// of the game — every tile of that letter leaves the rack and is never dealt again.
export function playWord(game, word) {
  const problem = wordProblem(game, word);
  if (problem) {
    game.message = problem;
    return { ok: false, problem };
  }
  const points = scoreWord(word);
  const taxedLetter = word[0];
  game.score += points;
  game.ledger.push({ word, points, taxedLetter });
  game.taxed.push(taxedLetter);
  game.lastTaxed = taxedLetter;

  const spent = countLetters(word);
  game.rack = game.rack.filter((letter) => {
    if (spent[letter]) { spent[letter] -= 1; return false; }
    return letter !== taxedLetter;
  });
  refillRack(game);
  game.message = `${word} banks ${points}. The Taxman confiscates every ${taxedLetter}!`;
  finishTurn(game);
  return { ok: true, points, taxedLetter };
}

// Spend a turn on a completely fresh rack. No word, no tax — just new letters.
export function freshRack(game) {
  if (game.over) return { ok: false, problem: 'The game is over — play again!' };
  game.rack = [];
  game.ledger.push({ word: null, points: 0, taxedLetter: null });
  refillRack(game);
  game.message = 'Fresh rack dealt. That cost a turn, but no letter was taxed.';
  finishTurn(game);
  return { ok: true };
}

// The best word currently hiding in the rack, preferring a cheap letter to sacrifice.
// Powers the hint button, the dead-rack check, and the screenshot autoplay.
export function bestWordInRack(game) {
  let best = null;
  for (const word of WORD_BANK) {
    if (word.length > RACK_SIZE) continue;
    if (game.ledger.some((entry) => entry.word === word)) continue;
    if (!canBuild(word, game.rack)) continue;
    const value = scoreWord(word) - (VOWELS.includes(word[0]) ? 12 : 0);
    if (!best || value > best.value) best = { word, value };
  }
  return best ? best.word : null;
}

export function buyHint(game) {
  if (game.over) return { ok: false, problem: 'The game is over — play again!' };
  const word = bestWordInRack(game);
  if (!word) return { ok: false, problem: 'No word hides in this rack — take a fresh one.' };
  game.score = Math.max(0, game.score - HINT_COST);
  game.message = `Hint (−${HINT_COST}): try ${word}. Its ${word[0]} will be taxed.`;
  return { ok: true, word };
}

export function bestLedgerWord(game) {
  let best = null;
  for (const entry of game.ledger) {
    if (entry.word && (!best || entry.points > best.points)) best = entry;
  }
  return best;
}
