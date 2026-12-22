'use strict';
// Zdjęcia w pytaniach i odpowiedziach: format zestawu, filtr stanu, CSV i wgrywanie (/api/uploads).
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sf = require('../server/setformat');
const csv = require('../server/csv');
const uploads = require('../server/uploads');
const { filterState } = require('../server/filter');
const { newGame, makeSet, doAct, addPlayers } = require('./helpers');

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201e2b5d35a0000000049454e44ae426082', 'hex');

function one(extra) {
  return { name: 'x', questions: [{ level: 1, text: 'Które zwierzę to kot?', answers: { A: 'a', B: 'b', C: 'c', D: 'd' }, correct: 'A', ...extra }] };
}

describe('format zestawu', () => {
  test('zdjęcie pytania i zdjęcia odpowiedzi są zapisywane', () => {
    const r = sf.validateSet(one({ image: '/uploads/abc.png', answerImages: { A: '/uploads/a.jpg', C: 'https://example.org/c.webp', D: '' } }));
    assert.equal(r.ok, true, JSON.stringify(r.errors));
    const q = r.data.questions[0];
    assert.equal(q.image, '/uploads/abc.png');
    assert.deepEqual(q.answerImages, { A: '/uploads/a.jpg', C: 'https://example.org/c.webp' });
  });

  test('odpowiedź może być samym zdjęciem, ale nie pustym polem', () => {
    const ok = sf.validateSet(one({ answers: { A: '', B: '', C: 'c', D: 'd' }, answerImages: { A: '/uploads/a.png', B: '/uploads/b.png' } }));
    assert.equal(ok.ok, true, JSON.stringify(ok.errors));
    assert.equal(ok.data.questions[0].answers.A, '');
    const bad = sf.validateSet(one({ answers: { A: '', B: 'b', C: 'c', D: 'd' } }));
    assert.deepEqual(bad.errors.map((e) => e.path), ['questions[0].answers.A']);
  });

  test('złe adresy zdjęć i powtórzone odpowiedzi to błąd', () => {
    const r = sf.validateSet(one({ image: '//evil.example/x.png', answerImages: { B: 'javascript:alert(1)', C: 'x.png' } }));
    assert.deepEqual(r.errors.map((e) => e.path).sort(), ['questions[0].answerImages.B', 'questions[0].answerImages.C', 'questions[0].image']);
    const dup = sf.validateSet(one({ answers: { A: '', B: '', C: 'c', D: 'd' }, answerImages: { A: '/uploads/a.png', B: '/uploads/a.png' } }));
    assert.deepEqual(dup.errors.map((e) => e.path), ['questions[0].answers']);
    // ten sam podpis, różne zdjęcia – w porządku
    const diff = sf.validateSet(one({ answers: { A: 'kot', B: 'kot', C: 'c', D: 'd' }, answerImages: { A: '/uploads/a.png', B: '/uploads/b.png' } }));
    assert.equal(diff.ok, true, JSON.stringify(diff.errors));
  });
});

describe('stan gry', () => {
  function gameWithImages() {
    const setData = makeSet();
    for (const q of setData.questions) {
      q.image = '/uploads/pytanie.png';
      q.answerImages = { A: '/uploads/a.png', B: '/uploads/b.png', D: '/uploads/d.png' };
      q.answers.A = '';
    }
    return newGame({ setData });
  }

  test('zdjęcia odpowiedzi wychodzą razem z odpowiedziami (prowadzący widzi wszystkie)', () => {
    const { game } = gameWithImages();
    const [p, viewer] = addPlayers(game, 3);
    doAct(game, 'assignPlayer', { playerId: p.id });
    doAct(game, 'startRound');
    assert.equal(game.state.questions[0].answerImages.A, '/uploads/a.png');
    doAct(game, 'showQuestion');
    let screen = filterState(game.state, { role: 'screen' }).round.question;
    assert.equal(screen.image, '/uploads/pytanie.png');
    assert.deepEqual(screen.answerImages, { A: null, B: null, C: null, D: null });
    const host = filterState(game.state, { role: 'host' }).round.question;
    assert.deepEqual(host.answerImages, { A: '/uploads/a.png', B: '/uploads/b.png', C: null, D: '/uploads/d.png' });
    doAct(game, 'showAnswer');
    screen = filterState(game.state, { role: 'screen' }).round.question;
    assert.deepEqual(screen.answerImages, { A: '/uploads/a.png', B: null, C: null, D: null });
    assert.equal(screen.answers.A, '');
    doAct(game, 'showAllAnswers');
    const play = filterState(game.state, { role: 'play', playerId: viewer.id }).round.question;
    assert.equal(play.answerImages.D, '/uploads/d.png');
  });
});

describe('CSV', () => {
  test('bez zdjęć – nagłówek jak dotąd; ze zdjęciami – dodatkowe kolumny i powrót bez strat', () => {
    const plain = sf.validateSet(one({})).data;
    assert.equal(csv.setToCsv(plain).split('\r\n')[0].replace('﻿', ''), csv.HEADER.join(';'));

    const withImg = sf.validateSet(one({ image: '/uploads/q.png', answers: { A: '', B: 'b', C: 'c', D: 'd' }, answerImages: { A: '/uploads/a.png' } })).data;
    const text = csv.setToCsv(withImg);
    assert.match(text.split('\r\n')[0], /;zdjecie;zdjecie_A;zdjecie_B;zdjecie_C;zdjecie_D$/);
    const back = csv.csvToSet(text, { name: 'x' });
    assert.equal(back.ok, true, JSON.stringify(back.errors));
    assert.equal(back.data.questions[0].image, '/uploads/q.png');
    assert.deepEqual(back.data.questions[0].answerImages, { A: '/uploads/a.png' });
  });
});

describe('wgrywanie zdjęć', () => {
  const ADMIN = { login: 'admin', password: 'tajne-haslo-1' };
  let srv; let base; let dir; let cookie = '';

  before(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'milion-up-'));
    const { createServer } = require('../server/index');
    srv = createServer({ dbFile: ':memory:', dataDir: dir, adminLogin: ADMIN.login, adminPassword: ADMIN.password, publicUrl: 'http://127.0.0.1', secureCookies: false });
    await new Promise((r) => srv.server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${srv.server.address().port}`;
    // logowanie (konto zakładane w tle – chwilę czekamy)
    for (let i = 0; i < 50; i++) {
      const res = await fetch(base + '/api/login', { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify(ADMIN) });
      if (res.ok) { cookie = /^sid=[^;]*/.exec(res.headers.getSetCookie()[0])[0]; break; }
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.ok(cookie, 'logowanie');
  });
  after(async () => { await srv.close(); fs.rmSync(dir, { recursive: true, force: true }); });

  const send = (body, type = 'image/png', withCookie = true) => fetch(base + '/api/uploads', {
    method: 'POST', headers: { origin: base, 'content-type': type, ...(withCookie ? { cookie } : {}) }, body,
  });

  test('bez logowania → 401', async () => {
    assert.equal((await send(PNG, 'image/png', false)).status, 401);
  });

  test('PNG: zapis pod skrótem treści, ten sam plik = ten sam adres, plik do pobrania', async () => {
    const r1 = await send(PNG);
    assert.equal(r1.status, 201);
    const { url } = await r1.json();
    assert.match(url, /^\/uploads\/[a-f0-9]{32}\.png$/);
    const r2 = await (await send(PNG, 'application/octet-stream')).json();
    assert.equal(r2.url, url);
    assert.ok(fs.existsSync(path.join(dir, 'uploads', path.basename(url))));
    const got = await fetch(base + url);
    assert.equal(got.status, 200);
    assert.match(got.headers.get('content-type'), /image\/png/);
    assert.match(got.headers.get('cache-control'), /immutable/);
    assert.deepEqual(Buffer.from(await got.arrayBuffer()), PNG);
  });

  test('SVG, tekst i pusty plik są odrzucane', async () => {
    const svg = await send(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), 'image/svg+xml');
    assert.equal(svg.status, 415);
    assert.equal((await send(Buffer.from('to nie jest obrazek, tylko tekst'), 'image/png')).status, 415);
    assert.equal((await send(Buffer.alloc(0))).status, 400);
    assert.equal((await fetch(base + '/uploads/..%2Fapp.db')).status, 404);
  });

  test('za duży plik → 413', async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(uploads.MAX_UPLOAD + 10)]);
    const r = await send(big);
    assert.equal(r.status, 413);
    assert.match((await r.json()).message, /8 MB/);
  });

  test('rozpoznawanie typów po bajtach', () => {
    assert.equal(uploads.detectType(PNG), 'png');
    assert.equal(uploads.detectType(Buffer.from('ffd8ffe000104a464946000101', 'hex')), 'jpg');
    assert.equal(uploads.detectType(Buffer.from('GIF89a......', 'latin1')), 'gif');
    assert.equal(uploads.detectType(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')), 'webp');
    assert.equal(uploads.detectType(Buffer.from('<svg></svg>  ')), null);
  });
});
