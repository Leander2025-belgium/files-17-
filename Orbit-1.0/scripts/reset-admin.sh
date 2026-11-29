#!/usr/bin/env bash
# Create an extra administrator, or reset an administrator's password.
#   sudo bash /srv/orbit/scripts/reset-admin.sh jij@domein.be            → generates a strong password
#   sudo ORBIT_ADMIN_PASSWORD='…' bash scripts/reset-admin.sh jij@domein.be
set -Eeuo pipefail
ORBIT_DIR="${ORBIT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
email="${1:-}"; [[ -n "$email" ]] || { echo "Gebruik: $0 <e-mailadres>" >&2; exit 1; }
files=(-f "$ORBIT_DIR/docker-compose.yml"); [[ -f "$ORBIT_DIR/docker-compose.override.yml" ]] && files+=(-f "$ORBIT_DIR/docker-compose.override.yml")
docker compose --project-directory "$ORBIT_DIR" "${files[@]}" --env-file "$ORBIT_DIR/.env" run --rm --no-deps \
  -e ORBIT_ADMIN_EMAIL="$email" -e ORBIT_ADMIN_PASSWORD="${ORBIT_ADMIN_PASSWORD:-}" migrate node scripts/create-admin.mjs
echo "Bestaande sessies van deze gebruiker blijven geldig tot ze verlopen; laat de gebruiker zo nodig 'Uitloggen op alle apparaten' kiezen."
