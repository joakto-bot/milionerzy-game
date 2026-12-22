'use strict';
// Jedno źródło stałych i prostych reguł gry: używają go game.js, games.js i setformat.js.

const deepFreeze = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === 'object') deepFreeze(v); }); return Object.freeze(o); };

const LETTERS = deepFreeze(['A', 'B', 'C', 'D']);
const LIFELINES = deepFreeze(['fifty', 'audience', 'phone']);

const LEVEL_MIN = 1;
const LEVEL_MAX = 12;

// Długości pól zestawu (znaki) i rozmiar zestawu.
const LIMITS = deepFreeze({
  name: 100,
  question: 300,
  answer: 120,
  note: 400,
  category: 30,
  image: 500,
  questions: 1000,
  fff: 200,
});

// Gra wymaga co najmniej tylu pytań i eliminacji (PROTOKOL 2).
const MIN_QUESTIONS = 12;
const MIN_FFF = 1;

// Drabinka.
const LADDER_MIN = 3;
const LADDER_MAX = 20;
const AMOUNT_MIN = 1;
const AMOUNT_MAX = 1e9;

const DEFAULT_LADDER = deepFreeze([
  [500, false], [1000, true], [2000, false], [5000, false], [10000, false], [20000, false],
  [40000, true], [75000, false], [125000, false], [250000, false], [500000, false], [1000000, false],
].map(([amount, safe]) => ({ amount, safe })));

const DEFAULT_SETTINGS = deepFreeze({
  currency: 'pkt',
  lifelines: ['fifty', 'audience', 'phone'],
  fffSeconds: 20,          // eliminacje „ułóż w kolejności”
  fffSingleSeconds: 12,    // eliminacje „jedna odpowiedź”
  fffRevealMs: 6000,       // od zamknięcia eliminacji do pokazania wyników na telefonach
  audienceSeconds: 20,
  phoneSeconds: 30,
  audienceLive: true,
  revealDelayMs: 2500,
  suspenseByLevel: true,   // suspens krótszy na niskich, dłuższy na wysokich szczeblach
  sounds: true,
  auto: false,             // gra prowadzi się sama (bez prowadzącego)
  online: false,           // każdy u siebie, bez projektora; zawsze razem z `auto`
  lektor: false,           // głos czyta pytania; domyślnie włącza się razem z `auto`
  jezyk: 'pl',             // w jakim języku mówi lektor: pl, en, de
  answerSeconds: 45,       // czas na odpowiedź, gdy gra prowadzi się sama
});

// Zakresy ustawień liczbowych: [min, max, etykieta]. Wartości całkowite.
const SETTING_RANGES = deepFreeze({
  fffSeconds: [5, 120, 'Czas eliminacji „ułóż w kolejności” (s)'],
  fffSingleSeconds: [5, 60, 'Czas eliminacji „jedna odpowiedź” (s)'],
  fffRevealMs: [2000, 15000, 'Czas animacji wyników eliminacji (ms)'],
  audienceSeconds: [5, 120, 'Czas głosowania publiczności (s)'],
  phoneSeconds: [10, 180, 'Czas telefonu (s)'],
  revealDelayMs: [0, 10000, 'Suspens przed wynikiem (ms)'],
  answerSeconds: [15, 180, 'Czas na odpowiedź w grze bez prowadzącego (s)'],
});
const BOOL_SETTINGS = deepFreeze(['audienceLive', 'suspenseByLevel', 'sounds', 'auto', 'online', 'lektor']);
const JEZYKI = deepFreeze(['pl', 'en', 'de']);
const CURRENCY_MAX = 10;
// Nagrody to punkty, nie pieniądze: jednostki walut są niedozwolone (gracze nie mogą pomyśleć,
// że grają o prawdziwe pieniądze). Zastępujemy je domyślną jednostką.
const MONEY_UNIT_RE = /^(zł|zl|złoty|złote|złotych|złotówek|złotówki|pln|gr|grosz|grosze|groszy|€|eur|euro|\$|usd|dolar|dolary|dolarów|£|gbp|funt|funty|funtów|chf|frank|franki|kč|czk|uah|hrywna|hrywny|hrywien)\.?$/i;
function isMoneyUnit(v) { return typeof v === 'string' && MONEY_UNIT_RE.test(v.trim()); }
// Nagroda na szczeblu może być tekstem (np. „Szóstka”, „10 min wcześniej na przerwę”).
const PRIZE_LABEL_MAX = 24;

// Uczestnicy.
const PLAYER_NAME_MAX = 20;
const MAX_PLAYERS = 300;

// Poziom trudności pytania dla szczebla `rung` (1…n) – przeskalowany do 1–12.
function levelForRung(rung, n) {
  if (!(n > 1)) return LEVEL_MIN;
  const r = Math.min(Math.max(1, rung), n);
  return Math.round(LEVEL_MIN + ((r - 1) * (LEVEL_MAX - LEVEL_MIN)) / (n - 1));
}

// Nagrody (wartości szczebli) dla pytania na szczeblu `level` (1…n): bieżąca, po błędzie, o co gra.
function winningsFor(ladder, level, answeredCorrectly) {
  const reached = answeredCorrectly ? level : level - 1;
  const current = reached > 0 ? ladder[reached - 1].amount : 0;
  let ifWrong = 0;
  for (let i = 0; i < level - 1; i++) if (ladder[i].safe) ifWrong = ladder[i].amount;
  const playingFor = ladder[Math.min(level, ladder.length) - 1].amount;
  return { current, ifWrong, playingFor };
}

// Długość suspensu przed wynikiem (ms) dla szczebla `level` z `n`.
function suspenseMs(settings, level, n) {
  const base = settings.revealDelayMs;
  if (!settings.suspenseByLevel) return base;
  let f = 1.6;
  if (level <= n / 3) f = 0.6;
  else if (level <= (3 * n) / 4) f = 1;
  return Math.round(base * f);
}

module.exports = {
  LETTERS, LIFELINES, LEVEL_MIN, LEVEL_MAX, LIMITS, MIN_QUESTIONS, MIN_FFF,
  LADDER_MIN, LADDER_MAX, AMOUNT_MIN, AMOUNT_MAX, DEFAULT_LADDER, DEFAULT_SETTINGS,
  SETTING_RANGES, BOOL_SETTINGS, JEZYKI, CURRENCY_MAX, PLAYER_NAME_MAX, MAX_PLAYERS, PRIZE_LABEL_MAX,
  isMoneyUnit, levelForRung, winningsFor, suspenseMs,
};
