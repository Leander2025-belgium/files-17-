#!/usr/bin/env bash
# Orbit — restore a back-up made by backup.sh
#   sudo bash restore.sh                       → lists available back-ups
#   sudo bash restore.sh orbit-20261129-031500 → restores that back-up (asks for confirmation)
#   ORBIT_RESTORE_YES=1                        → no confirmation prompt
set -Eeuo pipefail
ORBIT_DIR="${ORBIT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)}"
# Read single keys from .env without executing it.
envval() { sed -n "s/^$1=//p" "$ORBIT_DIR/.env" | tail -n1 | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/"; }
POSTGRES_USER="$(envval POSTGRES_USER)"; POSTGRES_DB="$(envval POSTGRES_DB)"; ORBIT_VERSION="$(envval ORBIT_VERSION)"
compose() { # docker-compose.override.yml (optional, yours) is applied when present
  local files=(-f "$ORBIT_DIR/docker-compose.yml"); [[ -f "$ORBIT_DIR/docker-compose.override.yml" ]] && files+=(-f "$ORBIT_DIR/docker-compose.override.yml")
  docker compose --project-directory "$ORBIT_DIR" "${files[@]}" --env-file "$ORBIT_DIR/.env" "$@"
}

name="${1:-}"
if [[ -z "$name" ]]; then
  echo "Beschikbare back-ups:"; ls -1 "$ORBIT_DIR/backups" 2>/dev/null | grep '^orbit-' || echo "  (geen)"; exit 0
fi
src="$ORBIT_DIR/backups/$(basename "$name")"
[[ -f "$src/database.dump" ]] || { echo "Back-up niet gevonden: $src" >&2; exit 1; }
( cd "$src" && sha256sum -c SHA256SUMS >/dev/null ) || { echo "Controlesom klopt niet — back-up is beschadigd." >&2; exit 1; }

if [[ "${ORBIT_RESTORE_YES:-0}" != "1" ]]; then
  read -r -p "Dit vervangt de huidige Orbit-database en uploads door $(basename "$src"). Typ HERSTEL om door te gaan: " ans
  [[ "$ans" == "HERSTEL" ]] || { echo "Geannuleerd."; exit 1; }
fi

echo "→ Veiligheidsback-up van de huidige toestand"
bash "$ORBIT_DIR/backup.sh" >/dev/null && echo "  ok"
echo "→ Web en worker stoppen"
compose stop web worker
echo "→ Database herstellen"
docker exec orbit-db psql -U "${POSTGRES_USER:-orbit}" -d postgres -v ON_ERROR_STOP=1 -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='${POSTGRES_DB:-orbit}' AND pid <> pg_backend_pid();" >/dev/null
docker exec orbit-db psql -U "${POSTGRES_USER:-orbit}" -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"${POSTGRES_DB:-orbit}\";" -c "CREATE DATABASE \"${POSTGRES_DB:-orbit}\" OWNER \"${POSTGRES_USER:-orbit}\";" >/dev/null
docker exec -i orbit-db pg_restore -U "${POSTGRES_USER:-orbit}" -d "${POSTGRES_DB:-orbit}" --no-owner --exit-on-error < "$src/database.dump"
echo "→ Uploads herstellen"
docker run --rm --user 0 -v orbit_uploads:/data -v "$src":/backup:ro --entrypoint sh "orbit-tools:${ORBIT_VERSION:-1.0.0}" -c "find /data -mindepth 1 -delete && tar xzf /backup/uploads.tar.gz -C /data && chown -R 1001:1001 /data"
echo "→ Migraties controleren en services starten"
compose run --rm --no-deps migrate npx --no-install prisma migrate deploy >/dev/null
compose up -d web worker
for i in $(seq 1 60); do
  docker exec orbit-web node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null && { echo "✓ Herstel voltooid en website gezond."; exit 0; }
  sleep 2
done
echo "! Herstel uitgevoerd, maar de healthcheck faalt. Bekijk: docker logs orbit-web" >&2; exit 1
