#!/usr/bin/env bash
# Orbit — back-up of the database, uploaded files and configuration.
#   sudo bash backup.sh                 → $ORBIT_DIR/backups/orbit-YYYYmmdd-HHMMSS/
#   ORBIT_BACKUP_KEEP=14 (default)      → number of back-ups to keep
# Daily at 03:15 via cron:  15 3 * * * root bash /srv/orbit/backup.sh >> /var/log/orbit-backup.log 2>&1
set -Eeuo pipefail
ORBIT_DIR="${ORBIT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)}"
KEEP="${ORBIT_BACKUP_KEEP:-14}"
[[ -f "$ORBIT_DIR/.env" ]] || { echo "Geen .env gevonden in $ORBIT_DIR" >&2; exit 1; }
# Read single keys from .env without executing it.
envval() { sed -n "s/^$1=//p" "$ORBIT_DIR/.env" | tail -n1 | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/"; }
POSTGRES_USER="$(envval POSTGRES_USER)"; POSTGRES_DB="$(envval POSTGRES_DB)"; ORBIT_VERSION="$(envval ORBIT_VERSION)"
ts="$(date +%Y%m%d-%H%M%S)"
dest="$ORBIT_DIR/backups/orbit-$ts"
mkdir -p "$dest"; chmod 700 "$ORBIT_DIR/backups" "$dest"

docker inspect orbit-db >/dev/null 2>&1 || { echo "Container orbit-db draait niet." >&2; exit 1; }
echo "→ Database"
docker exec orbit-db pg_dump -U "${POSTGRES_USER:-orbit}" -d "${POSTGRES_DB:-orbit}" -Fc --no-owner > "$dest/database.dump"
echo "→ Geüploade bestanden"
docker run --rm --user 0 -v orbit_uploads:/data:ro -v "$dest":/backup --entrypoint tar "orbit-tools:${ORBIT_VERSION:-1.0.0}" czf /backup/uploads.tar.gz -C /data .
echo "→ Configuratie"
cp "$ORBIT_DIR/.env" "$dest/env.backup"
chmod 600 "$dest"/*
( cd "$dest" && sha256sum database.dump uploads.tar.gz env.backup > SHA256SUMS )
echo "{\"created\":\"$(date -Iseconds)\",\"version\":\"${ORBIT_VERSION:-1.0.0}\"}" > "$dest/manifest.json"

# Retention
mapfile -t all < <(ls -1d "$ORBIT_DIR"/backups/orbit-* 2>/dev/null | sort)
if (( ${#all[@]} > KEEP )); then
  for old in "${all[@]:0:${#all[@]}-KEEP}"; do rm -rf -- "$old"; echo "  oude back-up verwijderd: $(basename "$old")"; done
fi
echo "✓ Back-up klaar: $dest ($(du -sh "$dest" | cut -f1))"
echo "  Tip: kopieer back-ups ook naar een andere locatie (NAS, externe schijf, objectopslag)."
