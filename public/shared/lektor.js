// Lektor po polsku, angielsku i niemiecku: głos AI ze strony z grami (../glos), a gdy go nie ma, głos wbudowany w przeglądarkę.
// Ten sam plik w każdej grze.
let ctx = null, wyjscie = null, scisz = () => {}, moc = 1, kod = 'pl', tura = 0, kolej = Promise.resolve(), gra = null;
const brak = {}, nagrania = new Map(), adres = (t, j) => new URL(`../glos?j=${j}&t=${encodeURIComponent(t)}`, import.meta.url);

// Rozpoznaje język pytania po częstych słowach i literach. Bez wyraźnego śladu zostaje język gry.
const slowa = (l, wiecej = '') => new RegExp(`${wiecej}(?<!\\p{L})(${l.replaceAll(' ', '|')})(?!\\p{L})`, 'giu');
const SLADY = {
  pl: slowa('kogo komu jaki jaka jakie jakim jakiej jak który która które którym której kto co czym czego ile gdzie skąd kiedy jest są się nie czy na od ma o za z w i u to po przy dla bez pod nad ze dlaczego wymień podaj nazwij', '[ąćęłńśźż]|cz|dz|\\p{L}(?:ować|owe|owy|owa|ych|ami|ego|iej|skie|ski|ska|uje|nia|nie|cie|esz|isz|asz)(?!\\p{L})|'),
  en: slowa('the is are was were what which who whose how many much of where when why does did do has have name an a and to in you your with for from it something someone people'),
  de: slowa('der die das den dem des ist sind war was wer wen wie wo wann warum womit welche welcher welches welchem welchen viele und ein eine einen einem hat haben nicht man im in von mit zu bei nenne du ihr', '[äöüß]|'),
};
const slad = (t, j) => (t.match(SLADY[j]) || []).length;
export function wykryj(t, dom = kod) {
  const s = String(t), naj = Object.keys(SLADY).map(j => [j, slad(s, j)]).sort((a, b) => b[1] - a[1] || (b[0] === dom) - (a[0] === dom))[0]; return naj[1] ? naj[0] : dom;
}
export const jezyk = j => { kod = SLADY[j] ? j : 'pl'; };
export const wJezyku = (pl, en, de) => ({ pl, en, de })[kod];

export function polacz(c, przycisz) { ctx = c; scisz = przycisz || scisz; wyjscie = c.createGain(); wyjscie.gain.value = moc; wyjscie.connect(c.destination); }
export function glosnosc(v) { moc = v > 0 ? .45 + .55 * v : 0; if (wyjscie) wyjscie.gain.setTargetAtTime(moc, ctx.currentTime, .05); }

function wczytaj(t, j) {
  const k = j + t; if (brak[j] > Date.now() || !ctx) return Promise.resolve(null); if (nagrania.has(k)) return nagrania.get(k);
  const p = fetch(adres(t, j), { signal: AbortSignal.timeout?.(6000) }).then(async r => { if (r.status === 404) brak[j] = Date.now() + 3e4; if (!r.ok) throw 0; return ctx.decodeAudioData(await r.arrayBuffer()); }).catch(() => { nagrania.delete(k); return null; });
  nagrania.set(k, p); if (nagrania.size > 40) nagrania.delete(nagrania.keys().next().value); return p;
}
const zagraj = b => new Promise(ok => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(wyjscie); s.onended = () => { if (gra?.s === s) gra = null; ok(); }; gra = { s, ok }; s.start(); });
const przegladarka = (t, j) => new Promise(ok => {
  if (!window.speechSynthesis) return ok(); const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().find(v => v.lang.startsWith(j)); u.lang = { pl: 'pl-PL', en: 'en-US', de: 'de-DE' }[j]; if (v) u.voice = v; u.rate = 1.1; u.volume = Math.min(1, moc);
  const koniec = () => { clearTimeout(z); ok(); }, z = setTimeout(koniec, 1500 + t.length * 110); u.onend = u.onerror = koniec; gra = { ok: koniec }; speechSynthesis.speak(u); // przeglądarka bez głosów nie zgłasza końca
});

export const szykuj = (t, j = kod) => { if (t) wczytaj(t, j); }; // pobiera wcześniej, żeby zdanie ruszyło bez czekania
export function cicho() { tura++; kolej = Promise.resolve(); const g = gra; gra = null; try { g?.s?.stop(); window.speechSynthesis?.cancel(); } catch { /* już skończył */ } g?.ok(); scisz(false); }
// Zwykle nowe zdanie przerywa poprzednie; z „po” czeka, aż tamto się skończy.
export function mow(t, { po = false, j = kod } = {}) {
  if (!t) return; if (!po) cicho(); const n = tura; wczytaj(t, j);
  kolej = kolej.then(async () => { if (n !== tura) return; const b = await wczytaj(t, j); if (n !== tura) return; scisz(true); try { b && ctx.state === 'running' ? await zagraj(b) : await przegladarka(t, j); } catch { /* cisza nie zatrzymuje gry */ } if (n === tura) scisz(false); });
}
