#!/usr/bin/env bash
# Orbit — update to a new version without losing customers, products, orders, images or settings.
#   1. Unzip the new release somewhere (e.g. ~/orbit-new/Orbit-1.x)
#   2. sudo bash ~/orbit-new/Orbit-1.x/update.sh          (updates /srv/orbit)
#      or, to rebuild the current installation in place:   sudo bash /srv/orbit/update.sh
# What happens: back-up → new files (keeps .env and backups/) → rebuild → migrations → seed (only adds missing data) → restart → healthcheck.
set -Eeuo pipefail
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ORBIT_DIR="${ORBIT_DIR:-/srv/orbit}"
[[ -f "$ORBIT_DIR/.env" ]] || ORBIT_DIR="$SRC_DIR"
[[ -f "$ORBIT_DIR/.env" ]] || { echo "Geen bestaande installatie gevonden (.env ontbreekt). Gebruik install.sh." >&2; exit 1; }
[[ $EUID -eq 0 ]] || { echo "Start met sudo." >&2; exit 1; }
compose() { # docker-compose.override.yml (optional, yours) is applied when present
  local files=(-f "$ORBIT_DIR/docker-compose.yml"); [[ -f "$ORBIT_DIR/docker-compose.override.yml" ]] && files+=(-f "$ORBIT_DIR/docker-compose.override.yml")
  docker compose --project-directory "$ORBIT_DIR" "${files[@]}" --env-file "$ORBIT_DIR/.env" "$@"
}

echo "→ 1/6 Back-up maken"
bash "$ORBIT_DIR/backup.sh"

if [[ "$SRC_DIR" != "$ORBIT_DIR" ]]; then
  echo "→ 2/6 Nieuwe bestanden kopiëren (configuratie en back-ups blijven behouden)"
  ( cd "$SRC_DIR" && tar --exclude='./web/node_modules' --exclude='./web/.next' --exclude='./.env' --exclude='./backups' -cf - . ) | ( cd "$ORBIT_DIR" && tar -xf - )
  chmod +x "$ORBIT_DIR"/*.sh
  # Add configuration keys introduced by the new version, without touching existing values.
  while IFS= read -r line; do
    key="${line%%=*}"
    [[ "$line" =~ ^[A-Z_]+= ]] && ! grep -q "^$key=" "$ORBIT_DIR/.env" && echo "$line" >> "$ORBIT_DIR/.env" && echo "  nieuwe instelling toegevoegd: $key"
  done < "$ORBIT_DIR/.env.example"
  new_version="$(sed -n 's/^ORBIT_VERSION=//p' "$ORBIT_DIR/.env.example")"
  [[ -n "$new_version" ]] && sed -i "s/^ORBIT_VERSION=.*/ORBIT_VERSION=$new_version/" "$ORBIT_DIR/.env"
else
  echo "→ 2/6 Bestanden ongewijzigd (in-place herbouw)"
fi

echo "→ 3/6 Images bouwen"
compose build
echo "→ 4/6 Database-migraties en nieuwe basisgegevens"
compose up -d db
compose run --rm --no-deps migrate
echo "→ 5/6 Services herstarten"
compose up -d --remove-orphans web worker
echo "→ 6/6 Healthcheck"
for i in $(seq 1 60); do
  docker exec orbit-web node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>r.json()).then(j=>{console.log('  versie',j.version);process.exit(j.status==='ok'?0:1)}).catch(()=>process.exit(1))" 2>/dev/null && { echo "✓ Update voltooid. Alle gegevens zijn behouden."; exit 0; }
  sleep 2
done
echo "! De nieuwe versie antwoordt niet. Herstel eventueel met: sudo bash $ORBIT_DIR/restore.sh <laatste back-up>" >&2
exit 1
