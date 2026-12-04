// render.js — draws The Letter Tax from engine state: tiles, ledger, progress, end card.

import { letterPoints, scoreWord, TARGET_SCORE, MAX_TURNS, bestLedgerWord } from './engine.js';

const el = (id) => document.getElementById(id);
const VOWELS = 'AEIOU';

function tile(letter, extraClass = '') {
  const node = document.createElement('div');
  node.className = `tile${VOWELS.includes(letter) ? ' vowel' : ''} ${extraClass}`.trim();
  node.innerHTML = `${letter}<small>${letterPoints(letter)}</small>`;
  return node;
}

export function renderWordLine(game, picked) {
  const line = el('wordline');
  line.replaceChildren();
  if (!picked.length) {
    const hint = document.createElement('span');
    hint.className = 'placeholder';
    hint.textContent = game.over ? '—' : 'click tiles or type to build a word…';
    line.append(hint);
    return;
  }
  const word = picked.map((i) => game.rack[i]).join('');
  picked.forEach((rackIndex, position) => {
    line.append(tile(game.rack[rackIndex], position === 0 ? 'doomed' : ''));
  });
  if (word.length >= 3) {
    const worth = document.createElement('span');
    worth.className = 'worth';
    worth.innerHTML = `+${scoreWord(word)} <span class="taxwarn">· ${word[0]} gets taxed</span>`;
    line.append(worth);
  }
}

export function renderRack(game, picked, onPick) {
  const rack = el('rack');
  rack.replaceChildren();
  game.rack.forEach((letter, index) => {
    const node = tile(letter, picked.includes(index) ? 'used' : '');
    node.title = `Use ${letter}`;
    node.addEventListener('click', () => onPick(index));
    rack.append(node);
  });
}

export function renderLedger(game) {
  const list = el('ledger');
  list.replaceChildren();
  for (const entry of game.ledger) {
    const row = document.createElement('li');
    if (entry.word) {
      row.innerHTML =
        `<span class="word">${entry.word}</span>` +
        `<span class="taxnote">${entry.taxedLetter} taxed</span>` +
        `<span class="pts">+${entry.points}</span>`;
    } else {
      row.innerHTML = '<span class="pass">fresh rack</span><span class="pts">+0</span>';
    }
    list.append(row);
  }
  el('ledgerempty').hidden = game.ledger.length > 0;
  el('taxed').innerHTML = game.taxed.length
    ? game.taxed.map((letter) => `<s>${letter}</s>`).join(' ')
    : '—';
}

export function renderScore(game) {
  el('score').textContent = game.score;
  el('turns').textContent = Math.max(0, MAX_TURNS - game.turnsUsed);
  const pct = Math.min(100, Math.round((game.score / TARGET_SCORE) * 100));
  el('progressfill').style.width = `${pct}%`;
  el('progresstext').textContent = game.over
    ? (game.won ? 'Target reached — the Taxman is beaten!' : `Short by ${TARGET_SCORE - game.score} points.`)
    : `${game.score} / ${TARGET_SCORE} to beat the Taxman`;
}

export function renderMessage(game, isBad = false) {
  const node = el('message');
  node.textContent = game.message;
  node.className = isBad ? 'bad' : '';
}

export function renderEndCard(game) {
  const card = el('endcard');
  card.hidden = !game.over;
  if (!game.over) return;
  const best = bestLedgerWord(game);
  el('endstamp').textContent = game.won ? 'PAID IN FULL' : 'BALANCE DUE';
  el('endtitle').textContent = game.won ? 'You beat the Taxman!' : 'The Taxman wins… this time';
  el('enddetail').innerHTML =
    `Final score <strong>${game.score}</strong> of ${TARGET_SCORE} in ${game.turnsUsed} words.<br>` +
    (best ? `Best word: <strong>${best.word}</strong> (+${best.points}).<br>` : '') +
    `Taxed away: <strong>${game.taxed.join(' ') || 'none'}</strong>.`;
}

export function renderAll(game, picked, onPick, messageIsBad = false) {
  renderScore(game);
  renderWordLine(game, picked);
  renderRack(game, picked, onPick);
  renderLedger(game);
  renderMessage(game, messageIsBad);
  renderEndCard(game);
}
