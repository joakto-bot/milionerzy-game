# Instalacja lokalna (własny komputer i sieć szkolna)

Ta instrukcja prowadzi od czystego komputera do działającej gry. Są tu dwa przypadki:

- **gra tylko na tym komputerze** – do przygotowania pytań i próby (rozdz. 1–4),
- **lekcja w sieci szkolnej bez serwera w internecie** – laptop nauczyciela jest serwerem, a projektor, tablet i telefony łączą się z nim przez Wi-Fi (rozdz. 5).

Serwer pod własną domeną (stały adres z HTTPS) opisuje osobny dokument: [WDROZENIE.md](WDROZENIE.md).

Spis treści:
1. [Czego potrzebujesz](#1-czego-potrzebujesz)
2. [Instalacja Node.js i Git](#2-instalacja-nodejs-i-git)
3. [Pobranie gry](#3-pobranie-gry)
4. [Pierwsze uruchomienie](#4-pierwsze-uruchomienie)
5. [Lekcja w sieci szkolnej](#5-lekcja-w-sieci-szkolnej)
6. [Alternatywa: Docker Desktop](#6-alternatywa-docker-desktop)
7. [Codzienne używanie, aktualizacja, kopie](#7-codzienne-używanie-aktualizacja-kopie)
8. [Gdy coś nie działa](#8-gdy-coś-nie-działa)

---

## 1. Czego potrzebujesz

| Co | Wymaganie |
|---|---|
| System | Windows 10/11, macOS 12+ albo Linux (Ubuntu, Debian, Fedora…) |
| Node.js | **22.13 lub nowszy** (zalecane 22 LTS albo 24 LTS). Starsze wersje nie mają wbudowanej bazy SQLite. |
| Git | do pobierania i aktualizacji gry (można zastąpić pobraniem pliku ZIP) |
| Miejsce | ok. 100 MB na program, plus zdjęcia do pytań |
| Przeglądarka | aktualny Chrome, Edge, Firefox albo Safari na wszystkich urządzeniach |

Telefony uczniów, tablet i komputer przy projektorze **nic nie instalują** – otwierają tylko strony w przeglądarce.

---

## 2. Instalacja Node.js i Git

### Windows
**Sposób 1 – instalatory (najprościej):**
1. Wejdź na <https://nodejs.org>, pobierz wersję **LTS** („Windows Installer (.msi)”) i zainstaluj z domyślnymi opcjami. Zaznaczenie „Automatically install the necessary tools” **nie jest potrzebne**.
2. Wejdź na <https://git-scm.com/download/win>, pobierz instalator i zainstaluj z domyślnymi opcjami.

**Sposób 2 – z terminala** (PowerShell, Windows 10/11 z `winget`):
```powershell
winget install OpenJS.NodeJS.LTS
```
```powershell
winget install Git.Git
```

Zamknij i otwórz ponownie PowerShell (żeby zobaczył nowe programy), a potem sprawdź:
```powershell
node -v
```
```powershell
git --version
```
`node -v` musi pokazać `v22.13.0` lub wyższą (np. `v22.20.0`, `v24.11.0`).

> Jeśli PowerShell zgłasza „nie można załadować pliku npm.ps1, ponieważ uruchamianie skryptów jest wyłączone”, wpisz raz:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```
> i potwierdź `T` (Tak). Możesz też używać zwykłego Wiersza poleceń (`cmd`) zamiast PowerShella.

### macOS
1. Wejdź na <https://nodejs.org>, pobierz wersję **LTS** („macOS Installer (.pkg)”) i zainstaluj.
2. Git: otwórz Terminal i wpisz `git --version`. Jeśli Gita nie ma, macOS sam zaproponuje instalację „Narzędzi wiersza poleceń” – zgódź się.

Albo przez Homebrew:
```bash
brew install node git
```

Sprawdź:
```bash
node -v
```

### Linux (Ubuntu / Debian)
Wersja Node.js z `apt install nodejs` w Ubuntu jest zwykle **za stara**. Zainstaluj ją z repozytorium NodeSource:
```bash
sudo apt-get update && sudo apt-get install -y curl git ca-certificates
```
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
```
```bash
sudo apt-get install -y nodejs
```
```bash
node -v
```

Bez uprawnień administratora możesz użyć `nvm` (instaluje Node.js tylko dla Twojego konta):
```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
```
Zamknij i otwórz terminal, potem:
```bash
nvm install 22
```

Fedora: `sudo dnf install nodejs git`, potem `node -v` – jeśli wersja jest starsza niż 22.13, użyj `nvm` jak wyżej.

---

## 3. Pobranie gry

Repozytorium jest **prywatne**, więc GitHub poprosi o zalogowanie.

### Sposób 1 – Git (zalecany, łatwa aktualizacja)
Wybierz folder, w którym ma leżeć gra (np. Dokumenty), i w terminalu:
```bash
git clone https://github.com/joakto-bot/milionerzy-game.git
```
```bash
cd milionerzy-game
```

Logowanie przy `git clone`:
- **Windows i macOS** – Git otworzy okno logowania do GitHuba w przeglądarce. Zaloguj się i zatwierdź.
- **Linux** – GitHub nie przyjmuje zwykłego hasła. Najprościej zainstalować GitHub CLI (`sudo apt install gh`), wpisać `gh auth login`, wybrać „GitHub.com → HTTPS → Login with a web browser”, a potem powtórzyć `git clone`. Można też podać jako hasło **token** z GitHub → Settings → Developer settings → Personal access tokens (uprawnienie „Contents: Read” dla tego repozytorium).

### Sposób 2 – plik ZIP (bez Gita)
1. Zaloguj się na GitHubie, otwórz stronę repozytorium, kliknij zielony przycisk **Code → Download ZIP**.
2. Rozpakuj archiwum (np. do `Dokumenty\milionerzy-game`).
3. W terminalu przejdź do tego folderu: `cd ścieżka\do\milionerzy-game`.

> Wskazówka (Windows): w Eksploratorze otwórz folder gry, kliknij pasek adresu, wpisz `powershell` i Enter – terminal otworzy się od razu we właściwym folderze.

### Instalacja zależności
W folderze gry (jednorazowo i po każdej aktualizacji):
```bash
npm ci
```
Polecenie pobiera biblioteki do folderu `node_modules` (ok. 1 minuta). Ostrzeżenia `npm warn` można zignorować; błąd `npm error` – patrz [rozdz. 8](#8-gdy-coś-nie-działa).

---

## 4. Pierwsze uruchomienie

### 4.1. Plik ustawień `.env`
Ustawienia (login i hasło organizatora, adres) najwygodniej trzymać w pliku `.env` w folderze gry. `npm start` wczytuje go sam.

1. Skopiuj wzór:
   - Windows (PowerShell): `Copy-Item .env.example .env`
   - macOS / Linux: `cp .env.example .env`
2. Otwórz `.env` w Notatniku / TextEdit / `nano` i ustaw:
   ```ini
   ADMIN_LOGIN=admin
   ADMIN_PASSWORD=wymysl-swoje-haslo
   ```
   Linię `DOMAIN=...` możesz zostawić – lokalnie nie ma znaczenia.

> Windows: Notatnik może zapisać plik jako `.env.txt`. W oknie „Zapisz jako” wybierz „Wszystkie pliki (*.*)” i wpisz nazwę `.env`.

Bez pliku `.env` można też podać ustawienia w komendzie:
- Linux / macOS: `ADMIN_LOGIN=admin ADMIN_PASSWORD=wymysl-swoje-haslo npm start`
- Windows (PowerShell): `$env:ADMIN_LOGIN="admin"; $env:ADMIN_PASSWORD="wymysl-swoje-haslo"; npm start`

### 4.2. Start
```bash
npm start
```
W terminalu pojawi się:
```
Droga do Miliona działa: http://localhost:3000  (port 3000)
  organizator: http://localhost:3000/admin
  projektor:   http://localhost:3000/screen
  tablet:      http://localhost:3000/seat
  uczniowie:   http://localhost:3000/play
Założono konto organizatora „admin”.
```
Terminal musi zostać otwarty, dopóki gra trwa. **Ctrl+C** zatrzymuje serwer.

### 4.3. Sprawdzenie
1. Otwórz <http://localhost:3000/admin> i zaloguj się loginem i hasłem z `.env`.
2. Na liście zestawów jest przykładowy zestaw pytań.
3. Próbna gra na jednym komputerze: utwórz grę, a potem w osobnych kartach (albo oknach) otwórz link prowadzącego, `/screen`, `/seat` i `/play`. Postępuj jak w [instrukcji prowadzenia](INSTRUKCJA.md).

### 4.4. Gdzie są dane
| Co | Gdzie |
|---|---|
| baza (konta, zestawy, gry) | `data/app.db` (+ pliki `app.db-wal`, `app.db-shm` w czasie pracy) |
| zdjęcia do pytań | `data/uploads/` |
| własne logo i tło | `public/assets/` ([README, rozdz. 3](../README.md#3-własne-logo-i-tło)) |

Konto organizatora zakłada się **tylko przy pierwszym starcie**. Późniejsza zmiana `ADMIN_PASSWORD` w `.env` nie zmienia hasła (serwer wypisze wtedy ostrzeżenie). Zmiana hasła albo drugie konto:
```bash
npm run create-admin -- admin noweHaslo123
```

---

## 5. Lekcja w sieci szkolnej

Laptop nauczyciela działa jako serwer, a wszystkie urządzenia łączą się z nim przez tę samą sieć Wi-Fi. Internet nie jest potrzebny (poza pierwszym `npm ci`).

### 5.1. Adres IP laptopa
Podłącz laptop do Wi-Fi, z którego będą korzystać uczniowie, i sprawdź jego adres:
- **Windows**: `ipconfig` w PowerShellu → sekcja „Karta sieci bezprzewodowej Wi-Fi” → **Adres IPv4**, np. `192.168.1.23`,
- **macOS**: Ustawienia systemowe → Wi-Fi → Szczegóły (przy podłączonej sieci) → TCP/IP → Adres IP, albo w Terminalu `ipconfig getifaddr en0`,
- **Linux**: `hostname -I` (pierwszy adres).

Adres zwykle zaczyna się od `192.168.`, `10.` albo `172.16.`–`172.31.`. Może się zmienić przy następnym podłączeniu do sieci – sprawdzaj go przed każdą lekcją.

### 5.2. Ustawienie adresu w `.env`
Dopisz w `.env` adres z IP laptopa (z niego powstaje kod QR dla telefonów):
```ini
PUBLIC_URL=http://192.168.1.23:3000
```
i uruchom ponownie:
```bash
npm start
```
W terminalu ma być `Droga do Miliona działa: http://192.168.1.23:3000`.

> Bez `PUBLIC_URL` kod QR prowadzi na `localhost`, czyli na telefon ucznia, a nie na laptop – telefony nie połączą się.

### 5.3. Zapora sieciowa
- **Windows**: przy pierwszym `npm start` pojawi się okno „Zapora Windows Defender zablokowała niektóre funkcje”. Zaznacz **Sieci prywatne** i kliknij „Zezwalaj na dostęp”.
  Jeśli okno się nie pojawiło albo sieć szkolna jest ustawiona jako **publiczna**, otwórz PowerShell **jako administrator** i dodaj regułę:
  ```powershell
  New-NetFirewallRule -DisplayName "Droga do Miliona" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private,Public
  ```
  (Usunięcie po lekcjach: `Remove-NetFirewallRule -DisplayName "Droga do Miliona"`.)
- **macOS**: przy pierwszym starcie może pojawić się pytanie „Czy aplikacja node ma akceptować połączenia przychodzące?” – kliknij **Pozwalaj**. Jeśli zapora jest włączona: Ustawienia → Sieć → Zapora → Opcje → dodaj `node` z „Zezwalaj na połączenia przychodzące”.
- **Linux z `ufw`**: `sudo ufw allow 3000/tcp`.

### 5.4. Test przed lekcją
1. Na laptopie: <http://192.168.1.23:3000/health> → `{"ok":true,...}`.
2. Na **telefonie podłączonym do tego samego Wi-Fi** (nie przez dane komórkowe!) otwórz `http://192.168.1.23:3000/play`. Ma się pokazać ekran wpisywania PIN-u.
3. Na komputerze przy projektorze otwórz `http://192.168.1.23:3000/screen`, na tablecie `http://192.168.1.23:3000/seat`.

Jeśli telefon nie otwiera strony, a laptop tak – sieć ma prawie na pewno **izolację klientów** (urządzenia w Wi-Fi nie widzą się nawzajem; częste w sieciach szkolnych i „gościnnych”). Rozwiązania:
- **własny router** (najpewniejsze): podłącz do niego laptop, projektor, tablet i telefony,
- **hotspot w telefonie nauczyciela** lub w laptopie (Windows: Ustawienia → Sieć → Hotspot mobilny) – sprawdź limit urządzeń (często 8–10),
- poproś administratora szkoły o sieć bez izolacji,
- albo użyj serwera z domeną ([WDROZENIE.md](WDROZENIE.md)) – działa z każdej sieci, także z danych komórkowych.

### 5.5. Ustawienia laptopa w czasie lekcji
- podłącz zasilacz i wyłącz usypianie (Windows: Ustawienia → System → Zasilanie → „Ekran i uśpienie” → Nigdy; macOS: Ustawienia → Bateria / Ekran blokady),
- nie zamykaj terminala z serwerem i nie zamykaj klapy laptopa,
- logowanie organizatora działa przez zwykłe `http://` – **nie** ustawiaj w `.env` `SECURE_COOKIES=1`.

---

## 6. Alternatywa: Docker Desktop

Jeśli wolisz nie instalować Node.js, grę można uruchomić w Dockerze.

1. Zainstaluj **Docker Desktop** z <https://www.docker.com/products/docker-desktop/> (Windows wymaga włączonego WSL 2 – instalator zaproponuje to sam) i uruchom go.
2. Pobierz grę (rozdz. 3, bez `npm ci`).
3. W folderze gry:
   - Linux / macOS:
     ```bash
     LAN_IP=192.168.1.23 ADMIN_PASSWORD=wymysl-swoje-haslo docker compose -f compose.local.yml up -d --build
     ```
   - Windows (PowerShell):
     ```powershell
     $env:LAN_IP="192.168.1.23"; $env:ADMIN_PASSWORD="wymysl-swoje-haslo"; docker compose -f compose.local.yml up -d --build
     ```
   (Na jednym komputerze bez sieci możesz pominąć `LAN_IP` – adres będzie `http://localhost:3000`.)
4. Otwórz `http://192.168.1.23:3000/admin`.

Przydatne polecenia (w folderze gry):
| Co | Polecenie |
|---|---|
| logi | `docker compose -f compose.local.yml logs -f` |
| zatrzymanie | `docker compose -f compose.local.yml down` |
| ponowne uruchomienie (np. inny `LAN_IP`) | to samo `up -d` co wyżej |
| zmiana hasła | `docker compose -f compose.local.yml exec app node --disable-warning=ExperimentalWarning scripts/create-admin.js admin noweHaslo123` |

Dane leżą w wolumenie Dockera `…_app_data_local` i nie znikają po `down`. Znikają dopiero po `down -v`.

---

## 7. Codzienne używanie, aktualizacja, kopie

**Uruchomienie** (każdorazowo): terminal → folder gry → `npm start`. Wcześniej sprawdź IP laptopa i `PUBLIC_URL` w `.env` (rozdz. 5).

**Aktualizacja do nowej wersji:**
```bash
git pull
```
```bash
npm ci
```
Przy wersji z pliku ZIP: pobierz nowy ZIP, rozpakuj w nowym miejscu, przenieś do niego folder `data/` i plik `.env` ze starej wersji, a potem `npm ci`.

**Kopia zapasowa** (np. przed aktualizacją): zatrzymaj serwer (Ctrl+C) i skopiuj cały folder `data/` w bezpieczne miejsce. Przy działającym serwerze bezpieczną kopię samej bazy robi:
```bash
node --disable-warning=ExperimentalWarning scripts/backup.js
```
(kopia trafia do `data/backups/`; zdjęcia z `data/uploads/` skopiuj osobno).

**Przeniesienie zestawów na inny komputer / serwer:** w `/admin` → Zestawy pytań → **Eksport** (JSON), a na drugim komputerze **Import**. Eksport zawiera tylko adresy zdjęć (`/uploads/…`), więc przy zestawach ze zdjęciami skopiuj też folder `data/uploads/` do `data/uploads/` na drugim komputerze (albo wgraj zdjęcia ponownie).

**Inny port** (gdy 3000 jest zajęty): w `.env` ustaw `PORT=3100` i `PUBLIC_URL=http://192.168.1.23:3100`.

**Odinstalowanie:** usuń folder gry (razem z nim znika baza i zdjęcia). Node.js i Git odinstalowuje się jak zwykłe programy.

---

## 8. Gdy coś nie działa

| Objaw | Przyczyna i rozwiązanie |
|---|---|
| `node` / `npm` / `git` „nie jest rozpoznawany jako polecenie” | po instalacji zamknij i otwórz terminal ponownie; jeśli nadal – zainstaluj ponownie z domyślnymi opcjami (dodają program do PATH) |
| `npm.ps1 … uruchamianie skryptów jest wyłączone` | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` albo użyj `cmd` |
| `bad option: --env-file-if-exists` albo komunikat o braku SQLite | za stary Node.js – zainstaluj 22.13+ (`node -v`) |
| `npm error … ENOTFOUND` / `ETIMEDOUT` przy `npm ci` | brak internetu albo szkolny serwer proxy blokuje npm – zrób `npm ci` w domu / na innej sieci |
| `EADDRINUSE: address already in use :::3000` | gra już działa w innym oknie albo port zajmuje inny program – zamknij tamto okno albo ustaw `PORT=3100` |
| `git clone` – `Repository not found` / `Authentication failed` | repozytorium jest prywatne: zaloguj się kontem, które ma do niego dostęp (rozdz. 3) |
| nie mogę się zalogować w `/admin` | sprawdź login i hasło z **pierwszego** startu; reset: `npm run create-admin -- admin noweHaslo123`; nie ustawiaj `SECURE_COOKIES=1` przy `http://` |
| serwer ostrzega „konto ma INNE hasło niż ADMIN_PASSWORD” | `.env` nie zmienia hasła istniejącego konta – użyj `create-admin` albo popraw `.env` |
| telefony nie otwierają strony z QR | `PUBLIC_URL` z IP laptopa (rozdz. 5.2), zapora (5.3), izolacja klientów Wi-Fi (5.4), telefon w tej samej sieci, nie na danych komórkowych |
| po zmianie sieci QR prowadzi pod stary adres | laptop dostał nowe IP – popraw `PUBLIC_URL` i uruchom ponownie `npm start` |
| projektor bez dźwięku | kliknij „Pełny ekran i dźwięk” (przeglądarka wymaga kliknięcia) i sprawdź głośność wyjścia HDMI |
| „Ten zestaw jest używany w trwającej grze” | zakończ starą grę w `/admin` → Gry |
