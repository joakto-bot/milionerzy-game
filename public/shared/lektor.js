// Lektor: głos AI ze strony z grami (../glos), a gdy go nie ma, głos wbudowany w przeglądarkę. Ten sam plik w każdej grze.
let ctx = null, wyjscie = null, scisz = () => {}, moc = 1, brak = false, tura = 0, kolej = Promise.resolve(), gra = null;
const nagrania = new Map(), adres = t => new URL('../glos?t=' + encodeURIComponent(t), import.meta.url);

export function polacz(c, przycisz) { ctx = c; scisz = przycisz || scisz; wyjscie = c.createGain(); wyjscie.gain.value = moc; wyjscie.connect(c.destination); }
export function glosnosc(v) { moc = v > 0 ? .45 + .55 * v : 0; if (wyjscie) wyjscie.gain.setTargetAtTime(moc, ctx.currentTime, .05); }

function wczytaj(t) {
  if (brak || !ctx) return Promise.resolve(null); if (nagrania.has(t)) return nagrania.get(t);
  const p = fetch(adres(t), { signal: AbortSignal.timeout?.(6000) }).then(async r => { if (r.status === 404) brak = true; if (!r.ok) throw 0; return ctx.decodeAudioData(await r.arrayBuffer()); }).catch(() => { nagrania.delete(t); return null; });
  nagrania.set(t, p); if (nagrania.size > 40) nagrania.delete(nagrania.keys().next().value); return p;
}
const zagraj = b => new Promise(ok => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(wyjscie); s.onended = () => { if (gra?.s === s) gra = null; ok(); }; gra = { s, ok }; s.start(); });
const przegladarka = t => new Promise(ok => {
  if (!window.speechSynthesis) return ok(); const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().find(v => v.lang.startsWith('pl')); u.lang = 'pl-PL'; if (v) u.voice = v; u.rate = 1.1; u.volume = Math.min(1, moc);
  const koniec = () => { clearTimeout(z); ok(); }, z = setTimeout(koniec, 1500 + t.length * 110); u.onend = u.onerror = koniec; gra = { ok: koniec }; speechSynthesis.speak(u); // przeglądarka bez głosów nie zgłasza końca
});

export const szykuj = t => { if (t) wczytaj(t); }; // pobiera wcześniej, żeby zdanie ruszyło bez czekania
export function cicho() { tura++; kolej = Promise.resolve(); const g = gra; gra = null; try { g?.s?.stop(); window.speechSynthesis?.cancel(); } catch { /* już skończył */ } g?.ok(); scisz(false); }
// Zwykle nowe zdanie przerywa poprzednie; z „po” czeka, aż tamto się skończy.
export function mow(t, { po = false } = {}) {
  if (!t) return; if (!po) cicho(); const n = tura; wczytaj(t);
  kolej = kolej.then(async () => { if (n !== tura) return; const b = await wczytaj(t); if (n !== tura) return; scisz(true); try { b && ctx.state === 'running' ? await zagraj(b) : await przegladarka(t); } catch { /* cisza nie zatrzymuje gry */ } if (n === tura) scisz(false); });
}
