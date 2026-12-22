#!/bin/sh
# Kopia zapasowa z działającego kontenera: baza (spójna kopia przez VACUUM INTO) i zdjęcia do pytań.
# Wynik ląduje poza Dockerem, w katalogu ./backups obok compose.yml:
#   backups/app-RRRR-MM-DD-GGMM.db   kopie bazy (starsze niż KEEP_DAYS dni są usuwane, domyślnie 14)
#   backups/uploads/                 wszystkie zdjęcia (nazwy to skróty treści, więc nic się nie nadpisuje)
# Do crona na serwerze, np.:
#   15 3 * * * cd /opt/droga-do-miliona && ./scripts/backup.sh >> backup.log 2>&1
set -e
cd "$(dirname "$0")/.."
KEEP_DAYS="${KEEP_DAYS:-14}"

docker compose exec -T app node --disable-warning=ExperimentalWarning scripts/backup.js
LATEST=$(docker compose exec -T app sh -c 'ls -1t /data/backups/app-*.db | head -n 1' | tr -d '\r')

mkdir -p backups/uploads
docker compose cp "app:$LATEST" backups/
if docker compose exec -T app test -d /data/uploads; then
  docker compose cp app:/data/uploads/. backups/uploads/
fi
find backups -maxdepth 1 -name 'app-*.db' -mtime +"$KEEP_DAYS" -delete
echo "Kopia poza kontenerem: backups/$(basename "$LATEST") + backups/uploads/ ($(ls backups/uploads | wc -l) zdjęć)"
