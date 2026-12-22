#!/bin/sh
# Przywrócenie kopii zapasowej zrobionej przez scripts/backup.sh (Docker, compose.yml).
# Użycie (w katalogu z compose.yml):
#   ./scripts/restore.sh backups/app-2026-12-01-0315.db
# Zatrzymuje aplikację, podmienia bazę, dogrywa zdjęcia z backups/uploads/ i uruchamia aplikację.
set -e
cd "$(dirname "$0")/.."
FILE="$1"
if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "Użycie: $0 backups/app-RRRR-MM-DD-GGMM.db" >&2
  ls -1 backups/app-*.db 2>/dev/null | tail -n 5 >&2
  exit 1
fi
DIR=$(cd "$(dirname "$FILE")" && pwd)
NAME=$(basename "$FILE")
UPL="$DIR/uploads"
[ -d "$UPL" ] || UPL="$DIR"

docker compose stop app
docker compose run --rm --no-deps -T \
  -v "$DIR:/restore:ro" -v "$UPL:/restore-uploads:ro" \
  app sh -c "set -e
    cp /data/app.db /data/app.db.przed-przywroceniem 2>/dev/null || true
    rm -f /data/app.db-wal /data/app.db-shm
    cp '/restore/$NAME' /data/app.db
    mkdir -p /data/uploads
    find /restore-uploads -maxdepth 1 -type f -regex '.*/[a-f0-9]*\.\(png\|jpg\|gif\|webp\)' -exec cp -n {} /data/uploads/ \;
    echo Przywrócono: $NAME"
docker compose up -d app
