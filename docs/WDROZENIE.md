# Wdrożenie na serwer pod własną domeną

Efekt: gra działa pod adresem `https://milion.twojadomena.pl` z każdego telefonu i z każdej sieci (szkolnej, domowej, komórkowej), z kłódką HTTPS. Certyfikat pobiera i odnawia się sam.

W całej instrukcji przykładowe wartości to:

| Przykład | Zamień na |
|---|---|
| `milion.twojadomena.pl` | Twoją domenę albo subdomenę |
| `203.0.113.10` | publiczny adres IPv4 serwera |
| `dlugie-silne-haslo` | hasło organizatora (min. 12 znaków) |

Instalacja na własnym komputerze i lekcja w sieci szkolnej bez serwera: [INSTALACJA.md](INSTALACJA.md).

Spis treści:
1. [Który wariant wybrać](#1-który-wariant-wybrać)
2. [Czego potrzebujesz](#2-czego-potrzebujesz)
3. [Domena: rekord DNS](#3-domena-rekord-dns)
4. [Przygotowanie serwera](#4-przygotowanie-serwera)
5. [Pobranie gry z prywatnego repozytorium](#5-pobranie-gry-z-prywatnego-repozytorium)
6. [Wariant A: Docker + Caddy (zalecany)](#6-wariant-a-docker--caddy-zalecany)
7. [Wariant B: Docker za istniejącym nginx](#7-wariant-b-docker-za-istniejącym-nginx)
8. [Wariant C: bez Dockera (Node.js + systemd)](#8-wariant-c-bez-dockera-nodejs--systemd)
9. [Po instalacji: logo, konto, test](#9-po-instalacji-logo-konto-test)
10. [Aktualizacja i cofnięcie wersji](#10-aktualizacja-i-cofnięcie-wersji)
11. [Kopie zapasowe i przywracanie](#11-kopie-zapasowe-i-przywracanie)
12. [Przeniesienie na inny serwer](#12-przeniesienie-na-inny-serwer)
13. [Monitoring, logi, bezpieczeństwo](#13-monitoring-logi-bezpieczeństwo)
14. [Gdy coś nie działa](#14-gdy-coś-nie-działa)
15. [Zmienne środowiskowe](#15-zmienne-środowiskowe)

---

## 1. Który wariant wybrać

| Wariant | Kiedy | HTTPS robi |
|---|---|---|
| **A. Docker + Caddy** | nowy, pusty serwer (VPS) – **najprostszy** | Caddy w kontenerze (sam pobiera certyfikat) |
| **B. Docker za istniejącym nginx** | na serwerze działa już strona WWW (nginx zajmuje porty 80/443) | Twój nginx + certbot |
| **C. Bez Dockera** | nie chcesz / nie możesz używać Dockera | Caddy albo nginx zainstalowany w systemie |

Rozdziały 2–5 są wspólne dla wszystkich wariantów. Potem wykonaj **tylko jeden** z rozdziałów 6, 7 albo 8.

---

## 2. Czego potrzebujesz

- **Serwer VPS** z Linuksem: **Ubuntu 24.04 / 22.04** albo **Debian 12**, publiczny adres IPv4, dostęp przez SSH (konto `root` albo użytkownik z `sudo`).
  Wystarczy **1 vCPU, 1 GB RAM, 10 GB dysku** – to obsłuży klasę 30–40 telefonów z zapasem. Przy wariantach z Dockerem lepiej 2 GB RAM (budowanie obrazu).
- **Domena** (np. `twojadomena.pl`) z dostępem do panelu DNS. Grę najwygodniej postawić na subdomenie, np. `milion.twojadomena.pl` – wtedy główna strona domeny zostaje bez zmian.
- Otwarte porty **80** i **443** (TCP; 443 również UDP dla HTTP/3) – port 80 jest potrzebny do wydania certyfikatu.
- Konto na GitHubie z dostępem do repozytorium gry (jest prywatne).

> Nazwa domeny nie powinna zawierać słowa „milionerzy” (zastrzeżona nazwa programu TV).

---

## 3. Domena: rekord DNS

1. Sprawdź adres IP serwera – w panelu dostawcy VPS albo na serwerze:
   ```bash
   curl -4 ifconfig.me
   ```
2. Zaloguj się do panelu, w którym zarządzasz domeną, i otwórz **Strefa DNS / Rekordy DNS / Zarządzanie DNS**:
   - OVH: Web Cloud → Domeny → *twoja domena* → Strefa DNS → Dodaj rekord,
   - home.pl: Domeny → *twoja domena* → Zarządzaj strefą DNS,
   - nazwa.pl: Panel → Domeny → Ustawienia DNS → Rekordy,
   - Cloudflare: *domena* → DNS → Records → Add record (chmurka **szara**, „DNS only” – przynajmniej do pierwszego uruchomienia).
3. Dodaj rekord:

   | Typ | Nazwa (host) | Wartość | TTL |
   |---|---|---|---|
   | A | `milion` | `203.0.113.10` (IPv4 serwera) | 3600 lub domyślny |
   | AAAA (tylko jeśli serwer ma IPv6) | `milion` | adres IPv6 serwera | domyślny |

   - Gra pod samą domeną (`twojadomena.pl`): w polu „Nazwa” wpisz `@` (albo zostaw puste) i później ustaw `DOMAIN=twojadomena.pl`.
   - **Nie** dodawaj rekordu AAAA, jeśli serwer nie ma działającego IPv6 – certyfikat może się wtedy nie wydać.
   - Jeśli dla `milion` istnieje już rekord CNAME, usuń go (CNAME i A dla tej samej nazwy wykluczają się).
4. Poczekaj kilka minut (czasem do kilku godzin) i sprawdź na dowolnym komputerze:
   ```bash
   nslookup milion.twojadomena.pl
   ```
   W odpowiedzi musi być `203.0.113.10`. Dopóki tak nie jest, nie uruchamiaj Caddy/certbota – kilka nieudanych prób może chwilowo zablokować wydanie certyfikatu.

---

## 4. Przygotowanie serwera

### 4.1. Logowanie
Z własnego komputera (Windows 10/11 ma `ssh` w PowerShellu; macOS i Linux w Terminalu):
```bash
ssh root@203.0.113.10
```
Przy pierwszym połączeniu potwierdź odcisk klucza (`yes`). Jeśli dostawca dał użytkownika innego niż `root` (np. `ubuntu`), loguj się nim i dopisuj `sudo` przed poleceniami administracyjnymi.

### 4.2. Aktualizacja systemu i strefa czasowa
```bash
apt-get update && apt-get -y upgrade
```
```bash
timedatectl set-timezone Europe/Warsaw
```
Strefa czasowa decyduje o godzinach w nazwach kopii zapasowych i w cronie.

Automatyczne poprawki bezpieczeństwa (zalecane):
```bash
apt-get install -y unattended-upgrades && dpkg-reconfigure -plow unattended-upgrades
```

### 4.3. Zapora
Jeśli używasz `ufw` (Ubuntu), **najpierw** zezwól na SSH, potem na WWW, i dopiero wtedy włącz zaporę:
```bash
ufw allow OpenSSH
```
```bash
ufw allow 80/tcp && ufw allow 443/tcp && ufw allow 443/udp
```
```bash
ufw enable
```
```bash
ufw status
```
U wielu dostawców (chmury, część VPS-ów) jest też zapora w panelu („Security group”, „Firewall”). Tam również otwórz 22, 80 i 443.

> Uwaga: porty opublikowane przez Dockera (wariant A) omijają `ufw`. Wariant A celowo publikuje tylko 80 i 443, a wariant B wiąże aplikację z `127.0.0.1`, więc nic więcej nie jest wystawione.

### 4.4. Docker (tylko warianty A i B)
```bash
curl -fsSL https://get.docker.com | sh
```
```bash
docker compose version
```
Ma się pokazać `Docker Compose version v2…` (lub nowsza). Pracując jako zwykły użytkownik, dodaj się do grupy `docker` i zaloguj ponownie:
```bash
sudo usermod -aG docker $USER
```

### 4.5. Git
```bash
apt-get install -y git
```

---

## 5. Pobranie gry z prywatnego repozytorium

Repozytorium jest prywatne, więc serwer potrzebuje dostępu do GitHuba. Najbezpieczniej przez **klucz wdrożeniowy (deploy key)** – daje dostęp tylko do odczytu i tylko do tego repozytorium.

1. Na serwerze utwórz klucz (bez hasła – wciśnij Enter przy pytaniach):
   ```bash
   ssh-keygen -t ed25519 -C "serwer-droga-do-miliona" -f ~/.ssh/github_milion
   ```
2. Wyświetl klucz publiczny i skopiuj całą linię:
   ```bash
   cat ~/.ssh/github_milion.pub
   ```
3. Na GitHubie: repozytorium → **Settings → Deploy keys → Add deploy key**. Tytuł np. „Serwer”, wklej klucz, **nie** zaznaczaj „Allow write access”, zapisz.
4. Powiedz SSH, żeby używał tego klucza dla GitHuba:
   ```bash
   printf 'Host github.com\n  IdentityFile ~/.ssh/github_milion\n  IdentitiesOnly yes\n' >> ~/.ssh/config
   ```
5. Pobierz grę do `/opt/droga-do-miliona`:
   ```bash
   git clone git@github.com:joakto-bot/milionerzy-game.git /opt/droga-do-miliona
   ```
   Przy pierwszym połączeniu potwierdź odcisk GitHuba (`yes`).
   ```bash
   cd /opt/droga-do-miliona
   ```

Jeśli chcesz konkretną gałąź (np. przed scaleniem zmian do domyślnej):
```bash
git checkout nazwa-galezi
```

> Alternatywa bez klucza: `git clone https://github.com/joakto-bot/milionerzy-game.git` i jako hasło podaj **token** (GitHub → Settings → Developer settings → Fine-grained tokens, dostęp tylko do tego repozytorium, „Contents: Read-only”).

---

## 6. Wariant A: Docker + Caddy (zalecany)

Uruchamia dwa kontenery: **app** (gra) i **caddy** (HTTPS na portach 80/443, sam pobiera i odnawia certyfikat Let's Encrypt). Porty 80 i 443 muszą być wolne – jeśli działa na nich już nginx/Apache, wybierz wariant B.

### 6.1. Konfiguracja
```bash
cd /opt/droga-do-miliona && cp .env.example .env
```
```bash
nano .env
```
Ustaw:
```ini
DOMAIN=milion.twojadomena.pl
ADMIN_LOGIN=admin
ADMIN_PASSWORD=dlugie-silne-haslo
```
Zapisz: **Ctrl+O**, Enter, **Ctrl+X**. Plik `.env` zawiera hasło – ogranicz do niego dostęp:
```bash
chmod 600 .env
```

### 6.2. Uruchomienie
```bash
docker compose up -d --build
```
Pierwsze budowanie trwa 1–3 minuty. Potem:
```bash
docker compose ps
```
Oba kontenery mają status `Up`, a `app` po kilkunastu sekundach `(healthy)`. Logi:
```bash
docker compose logs -f
```
Szukaj linii `Droga do Miliona działa: https://milion.twojadomena.pl` oraz w logach Caddy `certificate obtained successfully`. **Ctrl+C** kończy podgląd logów (gra działa dalej).

### 6.3. Sprawdzenie
- `https://milion.twojadomena.pl/health` → `{"ok":true,"games":0}` i kłódka w pasku adresu,
- `https://milion.twojadomena.pl/admin` → logowanie organizatora,
- `http://milion.twojadomena.pl` → przekierowanie na `https://`.

Kontenery uruchamiają się same po restarcie serwera (`restart: unless-stopped`).

### 6.4. Najważniejsze polecenia (w `/opt/droga-do-miliona`)
| Co | Polecenie |
|---|---|
| stan | `docker compose ps` |
| logi gry / Caddy | `docker compose logs -f app` / `docker compose logs -f caddy` |
| restart | `docker compose restart` |
| zatrzymanie | `docker compose down` (dane zostają) |
| zmiana hasła organizatora | `docker compose exec app node --disable-warning=ExperimentalWarning scripts/create-admin.js admin noweHaslo123` |
| po zmianie `.env` | `docker compose up -d` |

> **Nigdy** nie używaj `docker compose down -v` – `-v` usuwa wolumeny, czyli bazę, zdjęcia i certyfikaty.

---

## 7. Wariant B: Docker za istniejącym nginx

Aplikacja działa w Dockerze, ale jest dostępna tylko lokalnie na `127.0.0.1:3000`. HTTPS i domenę obsługuje nginx, który już masz na serwerze. Służy do tego plik `compose.proxy.yml` (bez Caddy).

### 7.1. Konfiguracja i start aplikacji
```bash
cd /opt/droga-do-miliona && cp .env.example .env && chmod 600 .env
```
```bash
nano .env
```
```ini
COMPOSE_FILE=compose.proxy.yml
DOMAIN=milion.twojadomena.pl
ADMIN_LOGIN=admin
ADMIN_PASSWORD=dlugie-silne-haslo
# jeśli port 3000 jest zajęty przez coś innego:
# APP_PORT=3100
```
Linia `COMPOSE_FILE=compose.proxy.yml` sprawia, że każde `docker compose …` w tym katalogu (także skrypty kopii zapasowych) używa właściwego pliku – nie trzeba dopisywać `-f`.
```bash
docker compose up -d --build
```
```bash
curl http://127.0.0.1:3000/health
```

### 7.2. nginx
Utwórz plik `/etc/nginx/sites-available/droga-do-miliona`:
```bash
nano /etc/nginx/sites-available/droga-do-miliona
```
```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 80;
    listen [::]:80;
    server_name milion.twojadomena.pl;

    # zdjęcia do pytań mają do 8 MB
    client_max_body_size 10m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        # WebSocket (Socket.IO) – bez tego telefony łączą się wolniej i tracą połączenie
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```
Jeśli w innym pliku nginx jest już blok `map $http_upgrade $connection_upgrade`, usuń go z tego pliku (nginx nie pozwala zdefiniować go dwa razy).

Włącz stronę i sprawdź konfigurację:
```bash
ln -s /etc/nginx/sites-available/droga-do-miliona /etc/nginx/sites-enabled/
```
```bash
nginx -t && systemctl reload nginx
```

### 7.3. Certyfikat HTTPS (certbot)
```bash
apt-get install -y certbot python3-certbot-nginx
```
```bash
certbot --nginx -d milion.twojadomena.pl --redirect
```
Podaj e-mail (powiadomienia o wygasaniu) i zaakceptuj warunki. Certbot dopisze do pliku `listen 443 ssl` i przekierowanie z http, a odnawianie ustawi sam (`systemctl list-timers | grep certbot`).

Sprawdź `https://milion.twojadomena.pl/health`.

> Apache, Traefik i inne serwery działają analogicznie: przekierowanie całego ruchu na `http://127.0.0.1:3000`, **włączona obsługa WebSocket** (w Apache moduły `proxy_http` i `proxy_wstunnel`), nagłówki `X-Forwarded-For` / `X-Forwarded-Proto` i limit wysyłanego pliku co najmniej 10 MB.

---

## 8. Wariant C: bez Dockera (Node.js + systemd)

Gra działa jako usługa systemowa, a HTTPS robi Caddy (najprościej) albo nginx.

### 8.1. Node.js
```bash
apt-get install -y curl ca-certificates
```
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
```
```bash
apt-get install -y nodejs && node -v
```
Wymagany Node.js **22.13 lub nowszy**.

### 8.2. Użytkownik, katalogi, zależności
Gra działa na osobnym koncie bez uprawnień administratora:
```bash
useradd --system --home /var/lib/droga-do-miliona --shell /usr/sbin/nologin milion
```
```bash
mkdir -p /var/lib/droga-do-miliona && chown milion:milion /var/lib/droga-do-miliona
```
Kod już jest w `/opt/droga-do-miliona` (rozdz. 5). Zainstaluj zależności:
```bash
cd /opt/droga-do-miliona && npm ci --omit=dev
```

### 8.3. Ustawienia
```bash
nano /etc/droga-do-miliona.env
```
```ini
PUBLIC_URL=https://milion.twojadomena.pl
HOST=127.0.0.1
PORT=3000
TRUST_PROXY=1
SECURE_COOKIES=1
DATA_DIR=/var/lib/droga-do-miliona
ADMIN_LOGIN=admin
ADMIN_PASSWORD=dlugie-silne-haslo
```
```bash
chmod 600 /etc/droga-do-miliona.env
```
`HOST=127.0.0.1` sprawia, że gra nie jest dostępna z internetu bezpośrednio – tylko przez Caddy/nginx.

### 8.4. Usługa systemd
```bash
nano /etc/systemd/system/droga-do-miliona.service
```
```ini
[Unit]
Description=Droga do Miliona (klasowy teleturniej)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=milion
Group=milion
WorkingDirectory=/opt/droga-do-miliona
EnvironmentFile=/etc/droga-do-miliona.env
ExecStart=/usr/bin/node --disable-warning=ExperimentalWarning server/index.js
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true
ReadWritePaths=/var/lib/droga-do-miliona

[Install]
WantedBy=multi-user.target
```
Uruchom i włącz autostart:
```bash
systemctl daemon-reload && systemctl enable --now droga-do-miliona
```
```bash
systemctl status droga-do-miliona
```
```bash
curl http://127.0.0.1:3000/health
```
Logi: `journalctl -u droga-do-miliona -f`.

### 8.5. HTTPS przez Caddy
Debian 12 i Ubuntu 24.04 mają Caddy w swoim repozytorium:
```bash
apt-get install -y caddy
```
Ubuntu 22.04 (albo gdy chcesz najnowszą wersję) – oficjalne repozytorium Caddy:
```bash
apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl gnupg
```
```bash
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
```
```bash
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
```
```bash
apt-get update && apt-get install -y caddy
```
Gdyby polecenia się zmieniły, aktualne są na <https://caddyserver.com/docs/install>.

Zastąp zawartość `/etc/caddy/Caddyfile`:
```bash
nano /etc/caddy/Caddyfile
```
```
milion.twojadomena.pl {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
	header {
		Strict-Transport-Security "max-age=31536000"
		-Server
	}
}
```
```bash
systemctl reload caddy && journalctl -u caddy -n 30
```
Caddy sam pobierze certyfikat. Sprawdź `https://milion.twojadomena.pl/health`.

Zamiast Caddy możesz użyć nginx + certbot dokładnie jak w [rozdz. 7.2–7.3](#72-nginx).

### 8.6. Zmiana hasła organizatora (wariant C)
```bash
cd /opt/droga-do-miliona && sudo -u milion DATA_DIR=/var/lib/droga-do-miliona node --disable-warning=ExperimentalWarning scripts/create-admin.js admin noweHaslo123
```

---

## 9. Po instalacji: logo, konto, test

1. Zaloguj się w `https://milion.twojadomena.pl/admin`. Konto organizatora zakłada się **tylko przy pierwszym starcie** z `ADMIN_LOGIN` / `ADMIN_PASSWORD`. Późniejsza zmiana tych wartości nie zmienia hasła – użyj polecenia zmiany hasła z rozdz. 6.4 / 8.6 (drugie konto zakłada się tym samym poleceniem z innym loginem).
2. **Własne logo i tło** – katalog `public/assets` z repozytorium jest podłączony do kontenera, więc wystarczy skopiować plik z własnego komputera:
   ```bash
   scp logo.png root@203.0.113.10:/opt/droga-do-miliona/public/assets/logo.png
   ```
   i odświeżyć strony (Ctrl+F5). Wymiary: [README, rozdz. 3](../README.md#3-własne-logo-i-tło). Plik dodany na serwerze nie jest w Gicie – zachowaj kopię u siebie.
3. **Próba generalna** przed pierwszą lekcją: utwórz grę z przykładowego zestawu, otwórz `/screen` na komputerze, `/seat` na tablecie, link prowadzącego na laptopie i dołącz 2–3 telefonami (także przez dane komórkowe). Przebieg: [INSTRUKCJA.md](INSTRUKCJA.md).

---

## 10. Aktualizacja i cofnięcie wersji

Nie aktualizuj w trakcie lekcji. Gry w toku są zapisywane w bazie i wznawiane po restarcie, ale telefony na chwilę stracą połączenie.

Przed aktualizacją zrób kopię (rozdz. 11), potem:

**Warianty A i B:**
```bash
cd /opt/droga-do-miliona && ./scripts/backup.sh
```
```bash
git pull && docker compose up -d --build
```

**Wariant C:**
```bash
cd /opt/droga-do-miliona && git pull && npm ci --omit=dev && systemctl restart droga-do-miliona
```

**Cofnięcie do poprzedniej wersji**, gdy coś działa źle:
```bash
git log --oneline -10
```
```bash
git checkout <identyfikator-poprzedniej-wersji>
```
i ponownie `docker compose up -d --build` (A/B) albo `npm ci --omit=dev && systemctl restart droga-do-miliona` (C). Powrót do najnowszej: `git checkout -` i `git pull`.

Sprzątanie starych obrazów Dockera (zwalnia miejsce na dysku): `docker image prune -f`.

---

## 11. Kopie zapasowe i przywracanie

Dane gry to:
- **baza** `app.db` – konta, zestawy pytań, ustawienia, gry,
- **zdjęcia do pytań** w katalogu `uploads/`.

W wariantach A i B leżą w wolumenie Dockera (`/data` w kontenerze), w wariancie C w `/var/lib/droga-do-miliona`.

### 11.1. Kopia – warianty A i B
```bash
cd /opt/droga-do-miliona && ./scripts/backup.sh
```
Skrypt robi spójną kopię bazy (także w trakcie gry) i kopiuje zdjęcia **poza Dockera**, do katalogu `/opt/droga-do-miliona/backups/`:
```
backups/app-2026-12-01-0315.db     kopia bazy (trzymane 14 dni, zmiana: KEEP_DAYS=30 ./scripts/backup.sh)
backups/uploads/                   wszystkie zdjęcia
```
Codzienna kopia o 3:15 (cron):
```bash
crontab -e
```
Dopisz linię:
```
15 3 * * * cd /opt/droga-do-miliona && ./scripts/backup.sh >> backup.log 2>&1
```

### 11.2. Kopia – wariant C
```bash
crontab -u milion -e
```
```
15 3 * * * cd /opt/droga-do-miliona && DATA_DIR=/var/lib/droga-do-miliona node --disable-warning=ExperimentalWarning scripts/backup.js >> /var/lib/droga-do-miliona/backup.log 2>&1
```
Kopie bazy trafiają do `/var/lib/droga-do-miliona/backups/`, zdjęcia są w `/var/lib/droga-do-miliona/uploads/`.

### 11.3. Kopia poza serwerem
Kopia na tym samym serwerze nie pomoże, gdy serwer zniknie. Co jakiś czas pobierz kopie na własny komputer (macOS / Linux / Windows z WSL):
```bash
rsync -av root@203.0.113.10:/opt/droga-do-miliona/backups/ ./kopie-droga-do-miliona/
```
albo bez `rsync` (także Windows PowerShell):
```bash
scp -r root@203.0.113.10:/opt/droga-do-miliona/backups ./kopie-droga-do-miliona
```
Dodatkowo zestawy pytań można eksportować w `/admin` (JSON) – to wygodna kopia samej treści pytań.

### 11.4. Przywracanie – warianty A i B
```bash
cd /opt/droga-do-miliona && ls backups/
```
```bash
./scripts/restore.sh backups/app-2026-12-01-0315.db
```
Skrypt zatrzymuje grę, zapisuje dotychczasową bazę jako `app.db.przed-przywroceniem` (w wolumenie), wstawia kopię, dogrywa brakujące zdjęcia z `backups/uploads/` i uruchamia grę ponownie. Hasła organizatorów wracają do stanu z kopii.

### 11.5. Przywracanie – wariant C
```bash
systemctl stop droga-do-miliona
```
```bash
cd /var/lib/droga-do-miliona && cp app.db app.db.przed-przywroceniem && rm -f app.db-wal app.db-shm
```
```bash
cp backups/app-2026-12-01-0315.db app.db && chown milion:milion app.db
```
```bash
systemctl start droga-do-miliona
```
Pliki `app.db-wal` i `app.db-shm` **trzeba** usunąć przed podmianą bazy – inaczej SQLite połączy je z wgraną kopią.

---

## 12. Przeniesienie na inny serwer

1. Na starym serwerze: `./scripts/backup.sh` (A/B) lub kopia z rozdz. 11.2 (C).
2. Na nowym serwerze: rozdziały 4–6 (albo 7/8), z tym samym `.env`.
3. Skopiuj katalog `backups/` ze starego serwera na nowy (np. przez swój komputer: `scp -r` w obie strony) do `/opt/droga-do-miliona/backups/`.
4. Na nowym serwerze: `./scripts/restore.sh backups/app-…db`.
5. Skopiuj własne logo / tło do `public/assets/`.
6. Zmień rekord A w DNS na IP nowego serwera. Caddy/certbot pobierze nowy certyfikat, gdy tylko DNS zacznie wskazywać nowy adres.

---

## 13. Monitoring, logi, bezpieczeństwo

**Monitoring:** dodaj `https://milion.twojadomena.pl/health` do darmowego monitora dostępności (np. UptimeRobot, Better Stack) z powiadomieniem e-mail. Odpowiedź `{"ok":true,"games":N}` oznacza, że gra działa (`N` – liczba trwających gier). Przed każdą lekcją otwórz `/health` i `/play` na telefonie.

**Logi:**
| Wariant | Gra | HTTPS |
|---|---|---|
| A | `docker compose logs -f app` | `docker compose logs -f caddy` |
| B | `docker compose logs -f app` | `/var/log/nginx/error.log` |
| C | `journalctl -u droga-do-miliona -f` | `journalctl -u caddy -f` |

**Miejsce na dysku:** `df -h /` oraz `docker system df` (A/B). Zdjęcia zajmują najwięcej – panel zmniejsza je do 1920 px, więc typowy zestaw ze zdjęciami to kilka–kilkadziesiąt MB.

**Bezpieczeństwo:**
- silne `ADMIN_PASSWORD` (12+ znaków); logowanie ma limit prób,
- **link prowadzącego jest tajny** – kto go ma, steruje grą; nie pokazuj go na projektorze,
- plik `.env` / `/etc/droga-do-miliona.env` z prawami `600`,
- logowanie na serwer kluczem SSH zamiast hasła (`ssh-copy-id root@203.0.113.10` z własnego komputera, potem w `/etc/ssh/sshd_config` `PasswordAuthentication no` i `systemctl reload ssh`) – najpierw sprawdź, że logowanie kluczem działa,
- automatyczne aktualizacje systemu (rozdz. 4.2) i co jakiś czas aktualizacja gry (rozdz. 10),
- gry nieaktywne przez 12 godzin kończą się same (`GAME_IDLE_HOURS`).

---

## 14. Gdy coś nie działa

| Objaw | Przyczyna i rozwiązanie |
|---|---|
| `nslookup` nie zwraca adresu serwera | rekord A jeszcze się nie rozszedł albo ma literówkę; sprawdź panel DNS i poczekaj |
| W logach Caddy `challenge failed` / `no solvers available` / brak certyfikatu | port 80 zamknięty (`ufw`, zapora w panelu dostawcy); DNS wskazuje inny adres; zbędny rekord AAAA; w Cloudflare włączone proxy (pomarańczowa chmurka) – przełącz na szarą |
| `Bind for 0.0.0.0:80 failed: port is already allocated` | porty 80/443 zajmuje nginx/Apache – użyj wariantu B albo wyłącz tamten serwer |
| `docker compose up` – `Ustaw DOMAIN w pliku .env` | brak `.env` w `/opt/droga-do-miliona` albo pusty `DOMAIN` |
| strona działa, ale QR prowadzi na `localhost` | brak `DOMAIN` (A/B) albo `PUBLIC_URL` (C); popraw i `docker compose up -d` / `systemctl restart droga-do-miliona` |
| `502 Bad Gateway` | gra nie działa: `docker compose ps` / `systemctl status droga-do-miliona` i logi; w wariancie B sprawdź `APP_PORT` i `proxy_pass` |
| telefony co chwilę tracą połączenie (za nginx) | brak nagłówków `Upgrade` / `Connection` w konfiguracji nginx (rozdz. 7.2) |
| wgrywanie zdjęcia kończy się błędem `413` | w nginx brak `client_max_body_size 10m;` |
| nie mogę się zalogować w `/admin` | hasło z **pierwszego** startu; reset poleceniem z rozdz. 6.4 / 8.6; za własnym proxy musi być HTTPS (ciasteczko `Secure`) |
| „Zapytanie z innej strony zostało odrzucone” przy logowaniu | własne proxy nie przekazuje nagłówka `Host` (nginx: `proxy_set_header Host $host;`), a adres w przeglądarce różni się od `DOMAIN` / `PUBLIC_URL` – dodaj nagłówek i używaj adresu z `DOMAIN` |
| `git clone` – `Permission denied (publickey)` | klucz wdrożeniowy nie jest dodany do repozytorium albo SSH go nie używa (rozdz. 5, krok 4) |
| przeglądarka ostrzega o certyfikacie | poczekaj minutę po pierwszym starcie; `docker compose logs caddy` / `journalctl -u caddy` |
| zabrakło miejsca na dysku | `docker image prune -f`, usuń stare kopie z `backups/` |

---

## 15. Zmienne środowiskowe

| Zmienna | Domyślnie | Opis |
|---|---|---|
| `DOMAIN` | – | domena dla Caddy i `compose.yml` / `compose.proxy.yml`; z niej powstaje `PUBLIC_URL` |
| `PUBLIC_URL` | `http://localhost:3000` | adres w kodach QR i linkach (w plikach compose ustawiany z `DOMAIN`) |
| `PORT` | `3000` | port aplikacji |
| `HOST` | `0.0.0.0` | adres, na którym aplikacja nasłuchuje; za proxy na tym samym serwerze `127.0.0.1` |
| `DATA_DIR` | `./data` (w Dockerze `/data`) | katalog bazy, zdjęć i kopii |
| `DB_FILE` | `<DATA_DIR>/app.db` | plik bazy |
| `UPLOADS_DIR` | `<DATA_DIR>/uploads` | zdjęcia do pytań wgrane w panelu |
| `ADMIN_LOGIN`, `ADMIN_PASSWORD` | – | konto organizatora zakładane przy starcie, jeśli nie istnieje |
| `SECURE_COOKIES` | wg `PUBLIC_URL` (`https://` → włączone) | ciasteczko logowania tylko przez HTTPS |
| `TRUST_PROXY` | `0` (w plikach compose i wariancie C: `1`) | ufaj nagłówkom `X-Forwarded-*` od proxy; bez proxy zostaw `0` |
| `SESSION_DAYS` | `14` | ważność logowania organizatora |
| `GAME_IDLE_HOURS` | `12` | po tylu godzinach bezczynności gra kończy się sama |
| `KEEP_DAYS` | `14` | ile dni trzymać kopie (`backup.sh`, `backup.js`) |
| `APP_PORT` | `3000` | tylko `compose.proxy.yml`: lokalny port, na którym nginx widzi grę |
| `COMPOSE_FILE` | `compose.yml` | który plik compose ma używać `docker compose` (wariant B: `compose.proxy.yml`) |
| `LAN_IP` | `localhost` | tylko `compose.local.yml` (laptop w sieci szkolnej, [INSTALACJA.md](INSTALACJA.md)) |
