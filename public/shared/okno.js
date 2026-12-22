// Tryb online: strona /online/ łączy w jednym oknie studio (ekran) i sterowanie (telefon).
// Tu jest to, co obie części wiedzą o tym oknie. Poza nim nic się nie zmienia.
export const OKNO = parent !== window && new URLSearchParams(location.search).has('okno');
export const powiedz = d => { if (OKNO) parent.postMessage({ okno: 1, ...d }, location.origin); };
export const adres = pin => new URL(`../online/?pin=${pin}`, import.meta.url).href; // od katalogu gry, bo strona gracza bywa bez ukośnika na końcu
// gra online otwarta zwykłym linkiem przechodzi na wspólne okno, a gra w sali z niego wychodzi
export function przejdz(online, pin, zwykle = '../graj/') {
  if (parent !== window && !OKNO || online === OKNO) return false;
  (OKNO ? parent : window).location.replace(online ? adres(pin) : new URL(`${zwykle}?pin=${pin}`, import.meta.url).href); return true;
}
// na telefonie systemowe „udostępnij”, na komputerze schowek; zwraca zdanie dla gracza
export async function zapros(pin, tytul) {
  const url = adres(pin); if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: tytul, text: `Zagraj z nami. PIN: ${pin}`, url }); return ''; } catch (e) { if (e.name === 'AbortError') return ''; } }
  try { await navigator.clipboard.writeText(url); return 'Link skopiowany. Wyślij go znajomym.'; } catch { /* bez HTTPS schowek działa tylko po staremu */ }
  const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok ? 'Link skopiowany. Wyślij go znajomym.' : `Podaj znajomym PIN ${pin}.`;
}
