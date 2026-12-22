'use strict';
// Gra bez prowadzącego (auto) i gra online: kolejne kroki robi serwer, gracz sam zatwierdza odpowiedź.
const test = require('node:test');
const assert = require('node:assert/strict');
const { newGame, addPlayers, must, currentQuestion, makeSet, doAct } = require('./helpers');
const { filterState } = require('../server/filter');

const play = (g, id) => filterState(g.state, { role: 'play', playerId: id, now: g.state.lastActivity });
function until(h, phase, max = 200000) {
  for (let t = 0; t < max; t += 250) { if (h.game.phase === phase) return; h.clock.advance(250); }
  assert.equal(h.game.phase, phase);
}
const canAnswer = (h) => { for (let t = 0; t < 60000; t += 250) { if (h.game.phase === 'Q_ANSWERS' && h.game.state.round.shownCount === 4) return; h.clock.advance(250); } assert.fail('brak pytania'); };
const good = (g) => { must(g.seatPropose(currentQuestion(g).correct)); must(g.seatFinal()); };

test('online zawsze idzie samo, a bez zmian ustawień grę prowadzi prowadzący', () => {
  const a = newGame({ settings: { online: true } });
  assert.equal(a.game.state.settings.auto, true);
  const b = newGame();
  const [p] = addPlayers(b.game, 1);
  doAct(b.game, 'assignPlayer', { playerId: p.id });
  b.clock.advance(120000);
  assert.equal(b.game.phase, 'INTRO_PLAYER');
  assert.equal(b.game.seatFinal().error, 'NOT_AUTO');
});

test('jedna osoba gra sama od startu do wyniku, a potem jeszcze raz', () => {
  const h = newGame({ settings: { online: true }, setData: makeSet({ perLevel: 1 }) });
  const [ola] = addPlayers(h.game, 1);
  must(h.game.lead(ola.id, 'start'));
  for (let i = 0; i < 12; i++) { canAnswer(h); good(h.game); until(h, 'Q_REVEAL'); h.clock.advance(6000); }
  assert.equal(h.game.phase, 'WIN');
  assert.equal(play(h.game, ola.id).goesOn, false);
  h.clock.advance(60000);
  assert.equal(h.game.phase, 'WIN', 'nikt więcej nie czeka na grę');
  must(h.game.lead(ola.id, 'rewanz'));
  assert.equal(h.game.phase, 'LOBBY');
  must(h.game.lead(ola.id, 'start'));
  assert.equal(h.game.phase, 'INTRO_PLAYER', 'pula pytań wróciła');
});

test('po czasie liczy się wybrana odpowiedź, a bez wyboru gracz zabiera to, co ma', () => {
  const h = newGame({ settings: { online: true, answerSeconds: 20 } });
  const [ola] = addPlayers(h.game, 1);
  must(h.game.lead(ola.id, 'start'));
  canAnswer(h);
  must(h.game.seatPropose(currentQuestion(h.game).correct));
  until(h, 'Q_LOCKED', 25000);
  until(h, 'Q_REVEAL');
  h.clock.advance(5300);
  canAnswer(h);
  assert.ok(play(h.game, ola.id).round.answerAt > h.clock.now());
  until(h, 'GAME_OVER', 25000);
  const f = play(h.game, ola.id).round.final;
  assert.deepEqual([f.amount, f.timeout], [500, true]);
});

test('koła ruszają od razu: komputer głosuje i odbiera telefon, a czas na odpowiedź stoi', () => {
  const h = newGame({ settings: { online: true, answerSeconds: 20 } });
  const [ola] = addPlayers(h.game, 1);
  must(h.game.lead(ola.id, 'start'));
  canAnswer(h);
  must(h.game.seatLifeline('audience'));
  assert.equal(h.game.state.round.answerAt, null);
  assert.equal(h.game.seatFinal().error, 'LIFELINE_ACTIVE');
  h.clock.advance(5100);
  const a = play(h.game, ola.id).round.audience;
  assert.equal(a.status, 'closed');
  assert.equal(Object.values(a.percent).reduce((x, y) => x + y, 0), 100);
  assert.ok(h.game.state.round.answerAt >= h.clock.now() + 14000);
  must(h.game.seatLifeline('phone'));
  h.clock.advance(5100);
  const ph = play(h.game, ola.id).round.phone;
  assert.equal(ph.friend.name, 'Komputer');
  assert.ok(ph.answer.letter);
  must(h.game.seatLifeline('fifty'));
  assert.equal(h.game.state.round.removed.length, 2);
});

test('kilka osób: eliminacje, fotel, a po rundzie następna osoba', () => {
  const h = newGame({ settings: { online: true } });
  const [ola, jan, ewa] = addPlayers(h.game, 3);
  assert.equal(h.game.lead(jan.id, 'start').error, 'NOT_LEAD');
  must(h.game.lead(ola.id, 'start'));
  assert.equal(h.game.phase, 'FFF_QUESTION');
  const q = h.game.state.fffQuestions.find((x) => x.id === h.game.state.fff.questionId);
  const right = q.type === 'single' ? q.correct : q.order;
  const wrong = q.type === 'single' ? 'A' : ['A', 'B', 'C', 'D'];
  h.clock.advance(1000);
  must(h.game.playFff(jan.id, right));
  must(h.game.playFff(ola.id, wrong));
  must(h.game.playFff(ewa.id, wrong));
  until(h, 'INTRO_PLAYER');
  assert.equal(h.game.state.round.playerId, jan.id);
  canAnswer(h);
  assert.equal(play(h.game, jan.id).me.drives, true);
  assert.deepEqual(play(h.game, jan.id).friends.map((p) => p.name), [ola.name, ewa.name]);
  assert.equal(play(h.game, ola.id).me.drives, false);
  must(h.game.seatPropose('A'));
  assert.equal(play(h.game, jan.id).round.question.proposal, 'A');
  assert.ok(!('proposal' in play(h.game, ola.id).round.question), 'inni nie widzą wahania');
  must(h.game.seatLeave());
  assert.equal(h.game.phase, 'GAME_OVER');
  h.clock.advance(11100);
  assert.equal(h.game.phase, 'FFF_QUESTION', 'następna osoba');
});

test('gdy nikt nie trafi w eliminacjach, po drugiej próbie decyduje los', () => {
  const h = newGame({ settings: { auto: true }, setData: makeSet({ fffCount: 4 }) });
  addPlayers(h.game, 2);
  doAct(h.game, 'autoStart');
  until(h, 'FFF_RESULTS'); until(h, 'FFF_QUESTION'); until(h, 'FFF_RESULTS'); until(h, 'INTRO_PLAYER');
});

test('kto zniknie z fotela, nie blokuje gry, a prowadzenie przejmuje następna osoba', () => {
  const h = newGame({ settings: { online: true, answerSeconds: 120 } });
  const [ola, jan] = addPlayers(h.game, 2);
  doAct(h.game, 'assignPlayer', { playerId: ola.id });
  canAnswer(h);
  h.game.setPlayerConnected(ola.id, false);
  assert.equal(play(h.game, jan.id).leadId, jan.id);
  until(h, 'GAME_OVER', 21000);
  h.clock.advance(11100);
  assert.equal(h.game.state.round.playerId, jan.id);
});

test('po restarcie serwera gra idzie dalej sama', () => {
  const { fromJSON } = require('../server/game');
  const h = newGame({ settings: { online: true } });
  const [ola] = addPlayers(h.game, 1);
  must(h.game.lead(ola.id, 'start'));
  canAnswer(h);
  const g = fromJSON(h.game.toJSON(), { clock: h.clock, random: () => 0.5 });
  g.setPlayerConnected(ola.id, true);
  h.game.dispose();
  h.clock.advance(60000);
  assert.equal(g.phase, 'GAME_OVER');
});
