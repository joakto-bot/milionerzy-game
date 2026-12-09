/* Droga do Miliona – wspólny klient (docs/techniczne/PROTOKOL.md, rozdz. 7).
   Wymaga /socket.io/socket.io.js załadowanego wcześniej. */
(function () {
  'use strict';

  // ---------- localStorage z zabezpieczeniem (tryb prywatny, blokady) ----------
  const store = {
    get(key) {
      try { const v = window.localStorage.getItem('milion:' + key); return v == null ? null : JSON.parse(v); } catch (e) { return null; }
    },
    set(key, value) {
      try { window.localStorage.setItem('milion:' + key, JSON.stringify(value)); } catch (e) { /* brak pamięci – trudno */ }
    },
    del(key) {
      try { window.localStorage.removeItem('milion:' + key); } catch (e) { /* nic */ }
    },
  };

  // ---------- Czas serwera ----------
  // Liczymy na zegarze monotonicznym (performance.now): zmiana zegara urządzenia nie psuje liczników.
  // offset = czas serwera − performance.now(); bierzemy próbkę z najmniejszym RTT spośród ostatnich 5.
  const perf = (window.performance && typeof window.performance.now === 'function') ? window.performance : { now: function () { return Date.now(); } };
  const samples = [];
  let offset = Date.now() - perf.now();
  function addSample(t0, server, t1) {
    const rtt = t1 - t0;
    samples.push({ rtt: rtt, off: server - (t0 + rtt / 2) });
    if (samples.length > 5) samples.shift();
    let best = samples[0];
    for (let i = 1; i < samples.length; i++) if (samples[i].rtt < best.rtt) best = samples[i];
    offset = best.off;
  }
  function now() { return perf.now() + offset; }

  // Losowy token (base64url, 22 znaki) – telefon wysyła go już przy pierwszym dołączeniu,
  // żeby ponowiony join przy słabym zasięgu nie tworzył drugiego uczestnika.
  function randomToken() {
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // ---------- Formatowanie ----------
  // Nagrody to punkty, nie pieniądze – waluty (zł, € …) nigdy nie są pokazywane (to samo sprawdza serwer).
  const MONEY_UNIT_RE = /^(zł|zl|złoty|złote|złotych|złotówek|złotówki|pln|gr|grosz|grosze|groszy|€|eur|euro|\$|usd|dolar|dolary|dolarów|£|gbp|funt|funty|funtów|chf|frank|franki|kč|czk|uah|hrywna|hrywny|hrywien)\.?$/i;
  function isMoneyUnit(v) { return typeof v === 'string' && MONEY_UNIT_RE.test(v.trim()); }
  const DEFAULT_UNIT = 'pkt';
  const fmt = {
    // liczba z twardymi spacjami co 3 cyfry + jednostka (np. „1 000 pkt”)
    money(amount, currency) {
      const n = Math.round(Number(amount) || 0);
      const s = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      const unit = isMoneyUnit(currency) ? DEFAULT_UNIT : currency;
      return unit ? s + ' ' + unit : s;
    },
    // Czy drabinka gry ma nagrody tekstowe („Szóstka”, „Plusik”…).
    hasLabels(game) {
      return !!(game && Array.isArray(game.ladder) && game.ladder.some((x) => x && x.label));
    },
    // Nagroda o wartości `amount` w grze `game`: tekst szczebla, a bez tekstu liczba z jednostką.
    // 0 przy nagrodach tekstowych = „brak”.
    prize(amount, game) {
      const g = game || {};
      const n = Math.round(Number(amount) || 0);
      const ladder = Array.isArray(g.ladder) ? g.ladder : [];
      for (let i = 0; i < ladder.length; i++) if (ladder[i] && ladder[i].amount === n && ladder[i].label) return ladder[i].label;
      if (fmt.hasLabels(g)) return n ? String(n) : 'brak';
      return fmt.money(n, g.currency === undefined ? DEFAULT_UNIT : g.currency);
    },
    // pozostały czas w sekundach (zaokrąglony w górę, nie mniej niż 0)
    secondsLeft(deadline) {
      if (!deadline) return 0;
      return Math.max(0, Math.ceil((deadline - now()) / 1000));
    },
    clock(seconds) {
      const s = Math.max(0, Math.floor(seconds));
      return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    },
  };

  function qs(name) {
    try { return new URLSearchParams(window.location.search).get(name); } catch (e) { return null; }
  }

  // ---------- Połączenie ----------
  function connect(opts) {
    const role = opts.role;
    const tokenKey = 'token:' + role;
    const noop = function () {};
    const onState = opts.onState || noop;
    const onFx = opts.onFx || noop;
    const onStatus = opts.onStatus || noop;
    const onJoin = opts.onJoin || noop;
    const onKicked = opts.onKicked || noop;

    // eslint-disable-next-line no-undef
    const socket = io({ transports: ['websocket', 'polling'], reconnectionDelayMax: 4000 });
    let lastState = null;
    let syncTimer = null;
    let pingFails = 0;
    let weak = false;
    let pendingToken = null; // token play wygenerowany, ale jeszcze niepotwierdzony przez serwer

    function emit(event, payload) {
      return new Promise(function (resolve) {
        if (!socket.connected) { resolve({ ok: false, error: 'OFFLINE', message: 'Brak połączenia z serwerem.' }); return; }
        socket.timeout(8000).emit(event, payload || {}, function (err, res) {
          if (err) resolve({ ok: false, error: 'TIMEOUT', message: 'Serwer nie odpowiada.' });
          else resolve(res || { ok: false, error: 'NO_RESPONSE', message: 'Brak odpowiedzi.' });
        });
      });
    }

    function setWeak(v) {
      if (weak === v) return;
      weak = v;
      if (socket.connected) onStatus(v ? 'weak' : 'online');
    }

    function syncTime() {
      if (!socket.connected) return;
      const t0 = perf.now();
      socket.timeout(4000).emit('time:ping', { t: Date.now() }, function (err, res) {
        if (err || !res || typeof res.server !== 'number') {
          pingFails++;
          if (pingFails >= 2) setWeak(true);
          return;
        }
        pingFails = 0;
        setWeak(false);
        addSample(t0, res.server, perf.now());
      });
    }

    function join() {
      const payload = Object.assign({}, typeof opts.joinPayload === 'function' ? opts.joinPayload() : (opts.joinPayload || {}));
      payload.role = role;
      const saved = store.get(tokenKey);
      if (saved && !payload.token) payload.token = saved;
      if (role === 'play' && !payload.token && payload.name) {
        if (!pendingToken) pendingToken = randomToken();
        payload.token = pendingToken;
      }
      return emit('join', payload).then(function (ack) {
        if (ack && ack.ok && ack.token) { store.set(tokenKey, ack.token); pendingToken = null; }
        if (ack && !ack.ok && ack.error !== 'TIMEOUT' && ack.error !== 'OFFLINE') pendingToken = null;
        if (ack && !ack.ok && (ack.error === 'BAD_TOKEN' || ack.error === 'GAME_ENDED')) store.del(tokenKey);
        onJoin(ack);
        return ack;
      });
    }

    socket.on('connect', function () {
      onStatus('online');
      syncTime();
      setTimeout(syncTime, 400);
      setTimeout(syncTime, 1200);
      clearInterval(syncTimer);
      pingFails = 0; weak = false;
      syncTimer = setInterval(syncTime, 5000);
      if (opts.autoJoin !== false) join();
    });
    socket.on('disconnect', function () { onStatus('offline'); clearInterval(syncTimer); });
    // Zdarzenia przeglądarki: utrata sieci widoczna od razu, powrót – natychmiastowa próba połączenia.
    window.addEventListener('offline', function () { onStatus('offline'); });
    window.addEventListener('online', function () {
      if (!socket.connected) { onStatus('connecting'); socket.connect(); }
      else { onStatus(weak ? 'weak' : 'online'); syncTime(); }
    });
    socket.io.on('reconnect_attempt', function () { onStatus('connecting'); });

    socket.on('state', function (state) {
      if (state && typeof state.serverNow === 'number' && samples.length === 0) {
        offset = state.serverNow - perf.now();
      }
      lastState = state;
      onState(state);
    });
    socket.on('fx', function (fx) { onFx(fx); });
    socket.on('kicked', function (msg) {
      store.del(tokenKey);
      onKicked(msg || {});
    });
    // Pomiar RTT zlecany przez serwer – odpowiadamy od razu.
    socket.on('rtt:ping', function (data, ack) { if (typeof ack === 'function') ack({ t: data && data.t }); });

    onStatus('connecting');
    // Gdy zakładka wraca na wierzch – od razu odśwież czas (telefony usypiają timery w tle).
    document.addEventListener('visibilitychange', function () { if (!document.hidden) syncTime(); });

    return {
      socket: socket,
      emit: emit,
      action: function (type, data) { return emit('host:action', Object.assign({ type: type }, data || {})); },
      rejoin: join,
      forgetToken: function () { store.del(tokenKey); },
      get state() { return lastState; },
    };
  }

  // ---------- Zdjęcia w pytaniach ----------
  // Tylko adresy http(s):// i ścieżki od / (serwer też to sprawdza – tu druga linia obrony).
  function imageUrl(v) {
    return typeof v === 'string' && /^(https?:\/\/|\/(?!\/))[^\s"'<>\\]+$/i.test(v) ? v : null;
  }
  // Miniatura zdjęcia w polu odpowiedzi (.lz-in): wstawiana za literą, usuwana, gdy zdjęcia nie ma.
  function setAnswerImage(inner, url, alt) {
    if (!inner) return;
    const u = imageUrl(url);
    let img = null;
    for (let i = 0; i < inner.children.length; i++) if (inner.children[i].classList.contains('ans-img')) img = inner.children[i];
    if (!u) {
      if (img) img.remove();
      inner.classList.remove('has-img');
      return;
    }
    if (!img) {
      img = document.createElement('img');
      img.className = 'ans-img';
      img.decoding = 'async';
      img.draggable = false;
      const letter = inner.querySelector('.lz-letter');
      if (letter && letter.parentNode === inner) letter.after(img); else inner.prepend(img);
    }
    if (img.getAttribute('src') !== u) img.setAttribute('src', u);
    img.alt = alt || '';
    inner.classList.add('has-img');
  }
  // Treść odpowiedzi do zdań typu „poprawna: B: Kraków” (odpowiedź może być samym zdjęciem).
  function answerLabel(q, l) {
    const t = q && q.answers ? q.answers[l] : null;
    if (t) return l + ': ' + t;
    if (q && q.answerImages && q.answerImages[l]) return l + ' (zdjęcie)';
    return l;
  }

  window.Milion = { connect: connect, now: now, store: store, fmt: fmt, qs: qs, isMoneyUnit: isMoneyUnit, imageUrl: imageUrl, setAnswerImage: setAnswerImage, answerLabel: answerLabel };
})();
