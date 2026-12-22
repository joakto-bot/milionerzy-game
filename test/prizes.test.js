'use strict';
// Nagrody: tekst na szczeblach drabinki i brak walut (to gra o punkty, nie o pieniądze).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { normalizeLadder, normalizeSettings, fromJSON, DEFAULT_SETTINGS } = require('../server/game');
const { isMoneyUnit, PRIZE_LABEL_MAX } = require('../server/rules');
const { filterState } = require('../server/filter');
const { newGame, makeSet } = require('./helpers');

const LABELS = ['Plusik', 'Naklejka', 'Szóstka', 'Dyplom'];
const textLadder = () => LABELS.map((label, i) => ({ amount: i + 1, label, safe: i === 1 }));

test('domyślna jednostka to punkty', () => {
  assert.equal(DEFAULT_SETTINGS.currency, 'pkt');
  assert.equal(normalizeSettings({}).currency, 'pkt');
});

test('waluty są zamieniane na punkty', () => {
  for (const c of ['zł', 'ZŁ', 'zl', 'PLN', 'złotych', '€', 'EUR', '$', 'usd', 'gr.']) {
    assert.equal(isMoneyUnit(c), true, c);
    assert.equal(normalizeSettings({ currency: c }).currency, 'pkt', c);
  }
  for (const c of ['pkt', 'punktów', 'gwiazdek', '⭐', '']) assert.equal(isMoneyUnit(c), false, c);
  assert.equal(normalizeSettings({ currency: 'gwiazdek' }).currency, 'gwiazdek');
});

test('drabinka: tekst szczebla zostaje, jest oczyszczany i skracany', () => {
  const l = normalizeLadder([
    { amount: 1, label: '  Plusik\n z  plusem ' },
    { amount: 2, label: 'x'.repeat(40), safe: true },
    { amount: 3, label: '' },
  ]);
  assert.deepEqual(l[0], { amount: 1, safe: false, label: 'Plusik z plusem' });
  assert.equal(l[1].label.length, PRIZE_LABEL_MAX);
  assert.equal('label' in l[2], false);
  // kolejność nadal wymaga rosnących wartości
  assert.equal(normalizeLadder([{ amount: 2, label: 'a' }, { amount: 1, label: 'b' }, { amount: 3, label: 'c' }]), null);
});

test('tekst nagród trafia na wszystkie ekrany', () => {
  const { game } = newGame({ ladder: textLadder(), setData: makeSet() });
  for (const role of ['screen', 'host', 'seat']) {
    const g = filterState(game.state, { role }).game;
    assert.deepEqual(g.ladder.map((r) => r.label), LABELS, role);
  }
  assert.equal(filterState(game.state, { role: 'screen' }).game.currency, 'pkt');
});

test('gra zapisana ze „zł” po wczytaniu pokazuje punkty', () => {
  const { game } = newGame();
  const saved = game.toJSON();
  saved.settings.currency = 'zł';
  const back = fromJSON(saved);
  assert.equal(back.state.settings.currency, 'pkt');
});
