// main.js — input and boot for The Letter Tax: clicks, keys, buttons, seeded games.

import { newGame, playWord, freshRack, buyHint, bestWordInRack } from './engine.js';
import { renderAll } from './render.js';

const params = new URLSearchParams(location.search);
const startSeed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9) + 1;

let game = newGame(startSeed);
let picked = []; // rack indices, in the order the player chose them

const currentWord = () => picked.map((i) => game.rack[i]).join('');
const draw = (bad = false) => renderAll(game, picked, pickTile, bad);

function pickTile(index) {
  if (game.over || picked.includes(index)) return;
  picked.push(index);
  draw();
}

function bankWord() {
  const result = playWord(game, currentWord());
  if (result.ok) picked = [];
  else shakeBoard();
  draw(!result.ok);
}

function shakeBoard() {
  const board = document.getElementById('board');
  board.classList.remove('shake');
  void board.offsetWidth; // restart the animation
  board.classList.add('shake');
}

function restart(seed = Math.floor(Math.random() * 1e9) + 1) {
  game = newGame(seed);
  picked = [];
  draw();
}

// A clicked button keeps keyboard focus, so the next Enter or Space meant for
// the game would press that button a second time — banking an empty word, or
// worse, dealing a fresh rack by accident. Hand focus back to the page after
// every button press so keys always belong to the rack.
for (const button of document.querySelectorAll('button')) {
  button.addEventListener('click', () => button.blur());
}

document.getElementById('bank').addEventListener('click', bankWord);
document.getElementById('clear').addEventListener('click', () => { picked = []; draw(); });
document.getElementById('shuffle').addEventListener('click', () => {
  // Shuffle only the tiles not already picked, so the word being built survives.
  const free = game.rack.map((_, i) => i).filter((i) => !picked.includes(i));
  const letters = free.map((i) => game.rack[i]);
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(game.rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  free.forEach((rackIndex, k) => { game.rack[rackIndex] = letters[k]; });
  draw();
});
document.getElementById('hint').addEventListener('click', () => {
  const result = buyHint(game);
  draw(!result.ok);
});
document.getElementById('fresh').addEventListener('click', () => {
  const result = freshRack(game);
  if (result.ok) picked = [];
  draw(!result.ok);
});
document.getElementById('restart').addEventListener('click', () => restart());
document.getElementById('again').addEventListener('click', () => restart());

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'Enter') { bankWord(); return; }
  if (event.key === 'Backspace') { picked.pop(); draw(); event.preventDefault(); return; }
  if (event.key === 'Escape') { picked = []; draw(); return; }
  const letter = event.key.toUpperCase();
  if (/^[A-Z]$/.test(letter)) {
    const index = game.rack.findIndex((tile, i) => tile === letter && !picked.includes(i));
    if (index >= 0) pickTile(index);
  }
});

// Screenshot states (?shot=play|end&seed=N): the game plays itself through the real
// rules — best word each turn — so the pictures show genuine mid-game and end states.
function autoplay(turns) {
  for (let t = 0; t < turns && !game.over; t++) {
    const word = bestWordInRack(game);
    if (word) playWord(game, word);
    else freshRack(game);
  }
}

const shot = params.get('shot');
if (shot === 'play') {
  autoplay(4);
  const next = bestWordInRack(game) || '';
  const used = new Set();
  picked = [...next.slice(0, 4)].map((letter) => {
    const index = game.rack.findIndex((tile, i) => tile === letter && !used.has(i));
    used.add(index);
    return index;
  }).filter((i) => i >= 0);
} else if (shot === 'end') {
  autoplay(99);
}

draw();
