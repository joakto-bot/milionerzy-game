# Droga do Miliona

![Droga do Miliona: ekran na projektorze i telefon gracza](docs/zdjecia/plansza.webp)

Klasowy teleturniej z drabinką do miliona, kołami ratunkowymi i nagrodami gwarantowanymi. Uczniowie grają na telefonach, gracz siedzi przy tablecie, a cała sala patrzy na projektor.

Gra się o punkty albo wpisane nagrody (np. „Szóstka”, „Plusik”), nie o prawdziwe pieniądze. Na telefonach i tabletach nie trzeba niczego instalować.

## Jak to wygląda

**Duży ekran**

| | |
|:---:|:---:|
| ![Uczniowie dołączają kodem QR](docs/zdjecia/poczekalnia.webp) | ![Eliminacje: kto najszybciej](docs/zdjecia/eliminacje.webp) |
| Uczniowie dołączają kodem QR | Eliminacje: kto najszybciej |
| ![Nagroda gwarantowana](docs/zdjecia/gwarantowana.webp) | ![Cała drabinka](docs/zdjecia/wygrana.webp) |
| Nagroda gwarantowana | Cała drabinka |

**Z rozgrywki**

| | |
|:---:|:---:|
| ![Wyniki eliminacji](docs/zdjecia/rozgrywka-1.webp) | ![Zapowiedź pytania](docs/zdjecia/rozgrywka-2.webp) |
| Wyniki eliminacji | Zapowiedź pytania |
| ![Koło 50:50](docs/zdjecia/rozgrywka-3.webp) | ![Telefon do przyjaciela](docs/zdjecia/rozgrywka-4.webp) |
| Koło 50:50 | Telefon do przyjaciela |
| ![Ostateczna odpowiedź](docs/zdjecia/rozgrywka-5.webp) | ![Dobra odpowiedź](docs/zdjecia/rozgrywka-6.webp) |
| Ostateczna odpowiedź | Dobra odpowiedź |
| ![Zła odpowiedź](docs/zdjecia/rozgrywka-7.webp) | ![Nagroda gwarantowana zostaje](docs/zdjecia/rozgrywka-8.webp) |
| Zła odpowiedź | Nagroda gwarantowana zostaje |

**Telefony uczniów**

![Telefony uczniów](docs/zdjecia/telefony.webp)

**Tablet gracza**

![Tablet gracza](docs/zdjecia/tablet.webp)

**Panel prowadzącego**, bez poprawnej odpowiedzi

![Panel prowadzącego w trakcie gry](docs/zdjecia/panel.webp)

## Online, bez projektora

![Droga do Miliona online na laptopie i telefonie](docs/zdjecia/online.webp)

Przy nowej grze wybierz **Online, każdy na swoim telefonie albo laptopie**. Każdy otwiera link u siebie i ma na jednym ekranie studio i swoje odpowiedzi, na telefonie albo laptopie. Jedna osoba może też zagrać sama. Gra prowadzi się sama: pokazuje pytanie, odlicza czas i pokazuje wynik. Gracze słyszą się przez zwykłą rozmowę, np. na Messengerze albo Discordzie.

Lektor czyta pytania i prowadzi grę po polsku, angielsku albo niemiecku. Samodzielnie uruchomiona gra używa głosu z przeglądarki; głos AI dodaje strona [Gry telewizyjne](https://github.com/joakto-bot/gry-telewizyjne). Trzy zestawy na start mają po 24 pytania z kategoriami.

## Kto gdzie siedzi

| Kto | Urządzenie | Adres |
|---|---|---|
| Organizator (przygotowuje pytania, tworzy grę) | dowolny komputer | `/admin` |
| Prowadzący | własny laptop (nie widzi poprawnych odpowiedzi) | tajny link prowadzącego z `/admin` |
| Sala | komputer podłączony do projektora | `/screen` |
| Gracz na gorącym fotelu | tablet | `/seat` |
| Uczniowie (eliminacje, publiczność, typowanie) | telefony | `/play` albo kod QR z projektora |

Dokumentacja:
- **[Instalacja lokalna](docs/INSTALACJA.md)**: Windows, macOS, Linux krok po kroku, lekcja w sieci szkolnej bez serwera, Docker Desktop.
- **[Wdrożenie na serwer z własną domeną](docs/WDROZENIE.md)**: DNS, przygotowanie VPS, trzy warianty (Docker + Caddy, Docker za nginx, bez Dockera z systemd), aktualizacje, kopie zapasowe i przywracanie.
- **[Instrukcja prowadzenia lekcji](docs/INSTRUKCJA.md)**: przebieg gry krok po kroku, panel prowadzącego, zmiana zestawu między graczami.
- Dla programistów: [plan](docs/techniczne/PLAN.md) · [protokół](docs/techniczne/PROTOKOL.md) · [styl](docs/techniczne/STYL.md) · [etapy](docs/techniczne/ETAPY.md).

## Trzy sposoby uruchomienia

| Sposób | Kiedy | Czego potrzeba | Instrukcja |
|---|---|---|---|
| **A. Na własnym komputerze** | próba, przygotowanie pytań | Node.js 22.13+ | [INSTALACJA.md, rozdz. 1–4](docs/INSTALACJA.md) |
| **B. Laptop w sieci szkolnej** | lekcja bez serwera w internecie | Node.js albo Docker, wszystkie urządzenia w tej samej sieci Wi-Fi | [INSTALACJA.md, rozdz. 5](docs/INSTALACJA.md#5-lekcja-w-sieci-szkolnej) |
| **C. Serwer z domeną** | stały adres, HTTPS, działa z każdej sieci | VPS z Linuksem i domena | [WDROZENIE.md](docs/WDROZENIE.md) |

### A. Na własnym komputerze
Wymaga Node.js 22.13+ (`node -v`) i Gita.
```bash
git clone https://github.com/joakto-bot/milionerzy-game.git
```
```bash
cd milionerzy-game && npm ci
```
Skopiuj `.env.example` jako `.env` i ustaw `ADMIN_LOGIN` oraz `ADMIN_PASSWORD`, a potem:
```bash
npm start
```
Otwórz `http://localhost:3000/admin`. Trzy przykładowe zestawy pytań są od razu na liście.

### B. Laptop w sieci szkolnej
W `.env` dopisz adres IP laptopa w sieci Wi-Fi (`ipconfig` / `hostname -I`), żeby kod QR prowadził telefony we właściwe miejsce:
```ini
PUBLIC_URL=http://192.168.1.23:3000
```
`npm start`, zezwól na dostęp w zaporze (sieć prywatna) i używaj adresu `http://192.168.1.23:3000/...` na projektorze, tablecie i telefonach. Albo Dockerem:
```bash
LAN_IP=192.168.1.23 ADMIN_PASSWORD=mojehaslo123 docker compose -f compose.local.yml up -d --build
```
> Sieci szkolne często blokują ruch między urządzeniami (izolacja klientów). Wtedy pomaga własny router albo hotspot – szczegóły w [INSTALACJA.md, rozdz. 5.4](docs/INSTALACJA.md#54-test-przed-lekcją).

### C. Serwer z własną domeną
1. U dostawcy domeny dodaj rekord **A**: `milion` → adres IP serwera.
2. Na serwerze z Dockerem:
   ```bash
   git clone https://github.com/joakto-bot/milionerzy-game.git /opt/droga-do-miliona
   ```
   ```bash
   cd /opt/droga-do-miliona && cp .env.example .env && nano .env
   ```
   W `.env` wpisz `DOMAIN=milion.twojadomena.pl` i silne `ADMIN_PASSWORD`.
   ```bash
   docker compose up -d --build
   ```
3. Po minucie otwórz `https://milion.twojadomena.pl/admin`. Certyfikat HTTPS Caddy pobiera sam.

Serwer, na którym działa już nginx, albo instalacja bez Dockera: [WDROZENIE.md, rozdz. 7–8](docs/WDROZENIE.md#1-który-wariant-wybrać).

## Lekcja w pięciu krokach
1. **Organizator** w `/admin` wybiera zestaw pytań, ustawia drabinkę i klika „Utwórz grę”. Dostaje PIN i **link prowadzącego**.
2. Na komputerze przy projektorze otwórz `/screen` i kliknij **„Pełny ekran i dźwięk”**. Na tablecie otwórz `/seat`. Oba pokażą kod parowania.
3. **Prowadzący** otwiera swój link na laptopie i wpisuje oba kody w polu **„1 Połącz urządzenie”**.
4. **Uczniowie** skanują kod QR z projektora i wpisują imię.
5. Prowadzący klika **„Start eliminacji”**, a potem prowadzi pytania przyciskiem podświetlonym na pomarańczowo (albo spacją). Po każdym graczu może **zmienić zestaw pytań** dla następnego.

Szczegóły i porady: [docs/INSTRUKCJA.md](docs/INSTRUKCJA.md).

## Własne logo i tło
- **Logo:** wrzuć plik `public/assets/logo.png` (PNG ma pierwszeństwo przed tymczasowym `logo.svg`; działa też `logo.webp`). Wszystkie ekrany biorą je z jednego adresu `/assets/logo`.
- **Wymiary:** logo poziome **2200 × 680 px**, logo kwadratowe **680 × 680 px**, przezroczyste tło, bez ramki. Na projektorze logo stoi w tle pustego pola nad pytaniem (pole 1254 × 384 px sceny 1920×1080, logo do 1100 × 340 px, przezroczystość 18 %). Nakładki kół ratunkowych pojawiają się nad nim.
- **Tło:** dodaj `public/assets/tlo.jpg` (1920 × 1080 px) i w `public/shared/style.css` ustaw:
  ```css
  --bg-image: linear-gradient(rgba(5,8,36,.55), rgba(5,8,36,.55)), url('/assets/tlo.jpg');
  ```
- Na serwerze z Dockerem katalog `public/assets` jest podłączony do kontenera, więc wystarczy skopiować plik i odświeżyć strony. Nie trzeba przebudowywać obrazu.

## Zestawy pytań
- W `/admin` → **Zestawy pytań**: nowy zestaw w edytorze, import pliku JSON albo CSV, eksport, „Duplikuj”.
- Zestaw musi mieć co najmniej **12 pytań** (po jednym na szczebel) i **1 pytanie eliminacyjne**.
- **Pytania się nie powtarzają.** Każdy szczebel bierze pytania ze swojego poziomu trudności, a pytanie, które padło, odpada do końca gry. Zestaw z 3 pytaniami na każdy poziom wystarczy więc dla 3 graczy. Przykładowy zestaw ma po 2 pytania na poziom.
- Gdy pytań zabraknie, panel prowadzącego pokazuje, na których szczeblach, i proponuje **„Zmień zestaw”** albo **„Zacznij zestaw od nowa”** (wszystkie pytania wracają do puli). Liczba graczy, dla których starczy pytań, jest widoczna w lobby.
- CSV (separator `;` lub `,`): `typ;poziom;pytanie;A;B;C;D;poprawna;usun5050;notatka`. Szablon można pobrać w panelu. Opcjonalne kolumny `zdjecie;zdjecie_A;zdjecie_B;zdjecie_C;zdjecie_D` z adresami zdjęć.
- **Zdjęcia**: w edytorze do pytania i do każdej odpowiedzi (JPG, PNG, GIF, WebP, do 8 MB; większe niż 1920 px panel zmniejsza). Pliki leżą w `data/uploads/` (w Dockerze w wolumenie `app_data`). Eksport JSON/CSV zawiera tylko adresy `/uploads/…` – na innym serwerze trzeba przenieść też ten katalog.
- Zestaw używany w trwającej grze jest zablokowany do edycji. Prowadzący może w trakcie gry przełączyć się na inny zestaw organizatora (między graczami).

## Gdy coś nie działa
| Objaw | Rozwiązanie |
|---|---|
| `node: bad option` / błąd SQLite przy starcie | zainstaluj Node 22.13+ (`node -v`) |
| Telefony nie otwierają strony z QR | `PUBLIC_URL` musi zawierać adres IP laptopa (nie `localhost`); sprawdź zaporę i izolację klientów w Wi-Fi |
| Projektor bez dźwięku | kliknij „Pełny ekran i dźwięk” (przeglądarka wymaga kliknięcia przed odtworzeniem dźwięku) |
| Nie mogę się zalogować przez `http://` w sieci lokalnej | nie ustawiaj `SECURE_COOKIES=1` bez HTTPS |
| Zapomniane hasło organizatora | `npm run create-admin -- admin noweHaslo123` (na serwerze: [WDROZENIE.md, rozdz. 6.4](docs/WDROZENIE.md#64-najważniejsze-polecenia-w-optdroga-do-miliona)) |
| Więcej problemów | [INSTALACJA.md, rozdz. 8](docs/INSTALACJA.md#8-gdy-coś-nie-działa) · [WDROZENIE.md, rozdz. 14](docs/WDROZENIE.md#14-gdy-coś-nie-działa) |
| „Ten zestaw jest używany w trwającej grze” | zakończ starą grę w `/admin` → Gry |

## Struktura projektu
```
server/            serwer Node.js: Express, Socket.IO, SQLite (silnik gry, API organizatora)
public/
  admin/           panel organizatora (/admin)
  host/            panel prowadzącego (/host?t=…)
  screen/          projektor (/screen)
  seat/            tablet gracza (/seat)
  play/            telefony uczniów (/play)
  shared/          wspólny styl, klient Socket.IO, dźwięki
  assets/          logo, fonty (tu wrzucasz własne logo i tło)
data/sets/         przykładowe zestawy pytań (dodawane każdemu kontu organizatora)
scripts/           zakładanie konta organizatora, kopie zapasowe i przywracanie
test/              testy jednostkowe i integracyjne, e2e/ – pełna gra w przeglądarkach
docs/              instrukcja, wdrożenie, techniczne/ – plan, protokół, styl
Dockerfile, Caddyfile                 obraz aplikacji, HTTPS
compose.yml                           serwer z domeną: gra + Caddy
compose.proxy.yml                     serwer z własnym nginx: sama gra na 127.0.0.1
compose.local.yml                     laptop w sieci szkolnej
```

## Testy
```bash
npm test
```
```bash
npm run e2e
```
```bash
npm run sim -- --url http://localhost:3000 --pin 123456 --players 30
```
`npm test` sprawdza zasady gry, filtr tajności, API, CSV i Socket.IO. `npm run e2e` rozgrywa pełną grę w przeglądarkach (Playwright) i zapisuje zrzuty w `test-results/e2e`. `sim` symuluje 30 telefonów.

## Nazwa i prawa
Mechanika teleturnieju z drabinką jest wolna, ale nazwa, logo, muzyka i wygląd programu „Milionerzy” / „Who Wants to Be a Millionaire?” są chronione i aplikacja ich nie używa. Font Barlow Semi Condensed: licencja SIL OFL (`public/assets/fonts/OFL.txt`). Dźwięki są syntezowane w przeglądarce.

## Pozostałe gry

Ta gra działa samodzielnie albo razem z czterema innymi w [Grach telewizyjnych](https://github.com/joakto-bot/gry-telewizyjne): jedna strona, jeden PIN, edytor pytań i własna domena.

[Familiada](https://github.com/joakto-bot/familiada), [Jeden z kilku](https://github.com/joakto-bot/Jeden-z-kilku), [Okrąg Fortuny](https://github.com/joakto-bot/okr-g-fortuny), [Stawiaj na milion](https://github.com/joakto-bot/stawiaj-na-milion)
