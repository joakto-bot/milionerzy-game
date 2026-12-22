// Gra online bez projektora: studio i sterowanie w jednym oknie. Obie części to te same strony, które działają w sali.
const $ = i => document.getElementById(i), b = document.body, studio = $('studio').firstElementChild, ster = $('ster'), Q = new URLSearchParams(location.search), KLUCZ = b.dataset.klucz + '-online-studio';
const pin = Q.get('pin') || ''; let bez = false, gra = ''; try { bez = localStorage.getItem(KLUCZ) === 'nie'; } catch { /* tryb prywatny */ }
const pamietaj = v => { try { localStorage.setItem(KLUCZ, v ? 'nie' : 'tak'); } catch { /* tryb prywatny */ } };
function uklad() {
  b.classList.toggle('gra', !!gra); b.classList.toggle('bez', bez); const byl = studio.dataset.u?.includes('pin=' + gra);
  // studio wczytuje się dopiero, gdy je widać: w ukrytej ramce grafika 3D startuje z zerowym rozmiarem
  const url = gra && !bez && (byl || $('studio').offsetHeight) ? `${b.dataset.studio || '../ekran/'}?okno=1&pin=${gra}` : 'about:blank';
  if (studio.dataset.u !== url) { studio.dataset.u = url; studio.contentWindow.location.replace(new URL(url, location.href)); }
}
addEventListener('message', e => {
  const m = e.data; if (e.origin !== location.origin || !m?.okno) return;
  if ('pin' in m) { gra = m.pin || ''; if (gra && Q.get('pin') !== gra) { Q.set('pin', gra); history.replaceState(null, '', '?' + Q); } }
  if ('praca' in m) b.classList.toggle('praca', !!m.praca); // kreator postaci albo klawiatura: na telefonie potrzebny cały ekran
  if ('ruch' in m) b.classList.toggle('ruch', !!m.ruch); // Twój ruch: na niskim telefonie studio ustępuje miejsca
  if (m.ukryj) { bez = true; pamietaj(true); }
  if (m.pelny) document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
  uklad();
});
addEventListener('resize', uklad);
$('pokaz').onclick = () => { bez = false; pamietaj(false); uklad(); };
// dotknięcie sterowania włącza też dźwięk studia, a pisanie na telefonie chowa studio pod klawiaturą
ster.addEventListener('load', () => {
  let w; try { w = ster.contentWindow; w.document; } catch { return; }
  for (const n of ['pointerdown', 'keydown']) w.addEventListener(n, () => { try { studio.contentWindow.dispatchEvent(new Event(n)); } catch { /* studio jeszcze się wczytuje */ } }, true);
  const pisze = e => { const t = e.target; if (t.matches?.('input:not([type=range]):not([type=color]),textarea') && matchMedia('(pointer:coarse)').matches) b.classList.toggle('pisze', e.type === 'focusin'); };
  w.document.addEventListener('focusin', pisze); w.document.addEventListener('focusout', pisze);
});
ster.src = `${b.dataset.ster}?okno=1${pin ? '&pin=' + encodeURIComponent(pin) : ''}`; uklad();
