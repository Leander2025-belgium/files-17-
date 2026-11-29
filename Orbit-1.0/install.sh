#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Orbit 1.0 — installer
#
#   unzip Orbit-1.0.zip -d ~/orbit-install
#   cd ~/orbit-install/Orbit-1.0
#   sudo bash install.sh
#
# Options (environment variables, all optional):
#   ORBIT_DIR=/srv/orbit            installation directory
#   ORBIT_PORT=8095                 external port
#   ORBIT_SITE_URL=https://…        public URL
#   ORBIT_BEHIND_PROXY=yes|no       Cloudflare Tunnel / reverse proxy in front of Orbit
#   ORBIT_ADMIN_EMAIL=…             first administrator
#   ORBIT_ADMIN_PASSWORD=…          leave empty to generate a strong password
#   ORBIT_NONINTERACTIVE=1          never prompt (use defaults / variables above)
#
# Safety: this script only creates resources named "orbit…" (containers orbit-*, network orbit_net,
# volumes orbit_db / orbit_uploads, directory $ORBIT_DIR). It never removes or modifies anything else.
# ─────────────────────────────────────────────────────────────────────────────
set -Eeuo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ORBIT_DIR="${ORBIT_DIR:-/srv/orbit}"
ORBIT_PORT="${ORBIT_PORT:-8095}"
NONINTERACTIVE="${ORBIT_NONINTERACTIVE:-0}"
LOG_FILE="/tmp/orbit-install-$(date +%Y%m%d-%H%M%S).log"

c_blue=$'\e[38;5;33m'; c_green=$'\e[32m'; c_yellow=$'\e[33m'; c_red=$'\e[31m'; c_dim=$'\e[2m'; c_off=$'\e[0m'
step_no=0
step() { step_no=$((step_no + 1)); printf "\n${c_blue}[%2d/12]${c_off} %s\n" "$step_no" "$1"; }
ok()   { printf "  ${c_green}✓${c_off} %s\n" "$1"; }
warn() { printf "  ${c_yellow}!${c_off} %s\n" "$1"; }
die()  { printf "\n${c_red}✗ %s${c_off}\n  Logbestand: %s\n" "$1" "$LOG_FILE" >&2; exit 1; }
trap 'die "Installatie afgebroken op regel $LINENO. Er werd niets buiten Orbit gewijzigd."' ERR

ask() { # ask "question" "default" -> echoes answer
  local q="$1" def="${2:-}" ans
  if [[ "$NONINTERACTIVE" == "1" || ! -t 0 ]]; then echo "$def"; return; fi
  read -r -p "  $q ${def:+[$def]} " ans </dev/tty || true
  echo "${ans:-$def}"
}
ask_secret() {
  local q="$1" ans=""
  if [[ "$NONINTERACTIVE" == "1" || ! -t 0 ]]; then echo ""; return; fi
  read -r -s -p "  $q " ans </dev/tty || true; echo >&2
  echo "$ans"
}
port_in_use() {
  local p="$1"
  if command -v ss >/dev/null 2>&1; then ss -H -ltn "sport = :$p" 2>/dev/null | grep -q . && return 0; fi
  if command -v lsof >/dev/null 2>&1; then lsof -iTCP:"$p" -sTCP:LISTEN >/dev/null 2>&1 && return 0; fi
  docker ps --format '{{.Ports}}' 2>/dev/null | grep -Eq "(:|^)$p->" && return 0
  return 1
}
rand_hex() { head -c "$1" /dev/urandom | od -An -tx1 | tr -d ' \n'; }
compose() { # docker-compose.override.yml (optional, yours) is applied when present
  local files=(-f "$ORBIT_DIR/docker-compose.yml"); [[ -f "$ORBIT_DIR/docker-compose.override.yml" ]] && files+=(-f "$ORBIT_DIR/docker-compose.override.yml")
  docker compose --project-directory "$ORBIT_DIR" "${files[@]}" --env-file "$ORBIT_DIR/.env" "$@"
}

printf "${c_blue}\n   ◯  Orbit 1.0 — installatie${c_off}\n   ${c_dim}Everything comes together.${c_off}\n"
exec 3>>"$LOG_FILE"

# ── 1. Requirements ──────────────────────────────────────────────────────────
step "Serververeisten controleren"
[[ $EUID -eq 0 ]] || die "Start het script met sudo: sudo bash install.sh"
command -v docker >/dev/null || die "Docker is niet geïnstalleerd. Zie https://docs.docker.com/engine/install/ubuntu/"
docker info >/dev/null 2>&1 || die "De Docker-daemon draait niet (sudo systemctl start docker)."
docker compose version >/dev/null 2>&1 || die "Docker Compose v2 ontbreekt (pakket docker-compose-plugin)."
ok "Docker $(docker version --format '{{.Server.Version}}'), Compose $(docker compose version --short)"
[[ -f "$SRC_DIR/docker-compose.yml" && -d "$SRC_DIR/web" ]] || die "Start install.sh vanuit de uitgepakte map Orbit-1.0."
if [[ -f /etc/os-release ]]; then . /etc/os-release; ok "Besturingssysteem: ${PRETTY_NAME:-onbekend}"; fi
mem_mb=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 0)
(( mem_mb >= 2000 )) && ok "Geheugen: ${mem_mb} MB" || warn "Weinig geheugen (${mem_mb} MB). Aanbevolen: minstens 2 GB voor het bouwen."
parent="$(dirname "$ORBIT_DIR")"; mkdir -p "$parent"
free_gb=$(df -Pk "$parent" | awk 'NR==2 {print int($4/1024/1024)}')
(( free_gb >= 5 )) && ok "Vrije schijfruimte: ${free_gb} GB" || die "Te weinig schijfruimte in $parent (${free_gb} GB, minstens 5 GB nodig)."

# Refuse to clobber an existing installation or foreign resources with our names.
if [[ -f "$ORBIT_DIR/.env" ]]; then die "Er staat al een Orbit-installatie in $ORBIT_DIR. Gebruik update.sh om bij te werken."; fi
for c in orbit-web orbit-db orbit-worker orbit-migrate; do
  if docker ps -a --format '{{.Names}}' | grep -qx "$c"; then die "Er bestaat al een container met de naam $c. Er wordt niets overschreven."; fi
done
for v in orbit_db orbit_uploads; do
  if docker volume ls --format '{{.Name}}' | grep -qx "$v"; then die "Docker-volume $v bestaat al (mogelijk van een vorige installatie). Controleer dit handmatig; er wordt niets overschreven."; fi
done
ok "Geen conflicterende containers of volumes"

# ── 2. Port ──────────────────────────────────────────────────────────────────
step "Poort controleren"
ORBIT_PORT="$(ask "Externe poort voor Orbit?" "$ORBIT_PORT")"
[[ "$ORBIT_PORT" =~ ^[0-9]+$ ]] && (( ORBIT_PORT > 0 && ORBIT_PORT < 65536 )) || die "Ongeldige poort: $ORBIT_PORT"
while port_in_use "$ORBIT_PORT"; do
  warn "Poort $ORBIT_PORT is al in gebruik."
  [[ "$NONINTERACTIVE" == "1" ]] && die "Kies een vrije poort met ORBIT_PORT=…"
  ORBIT_PORT="$(ask "Kies een andere poort:" "$((ORBIT_PORT + 1))")"
done
ok "Poort $ORBIT_PORT is vrij"

BEHIND_PROXY="${ORBIT_BEHIND_PROXY:-$(ask "Gebruik je Cloudflare Tunnel of een reverse proxy op deze server? (ja/nee)" "nee")}"
if [[ "$BEHIND_PROXY" =~ ^(j|ja|y|yes)$ ]]; then ORBIT_BIND="127.0.0.1"; TRUST_PROXY="true"; ok "Orbit luistert enkel lokaal (127.0.0.1:$ORBIT_PORT) voor je proxy/tunnel"; else ORBIT_BIND="0.0.0.0"; TRUST_PROXY="false"; ok "Orbit is bereikbaar op alle netwerkinterfaces (poort $ORBIT_PORT)"; fi
default_url="http://$(hostname -I 2>/dev/null | awk '{print $1}' || echo localhost):$ORBIT_PORT"
[[ "$ORBIT_BIND" == "127.0.0.1" ]] && default_url="https://orbit.example.com"
SITE_URL="${ORBIT_SITE_URL:-$(ask "Publieke URL van de website?" "$default_url")}"
SITE_URL="${SITE_URL%/}"

# ── 3. Directories ───────────────────────────────────────────────────────────
step "Mappen aanmaken"
mkdir -p "$ORBIT_DIR" "$ORBIT_DIR/backups"
if [[ "$SRC_DIR" != "$ORBIT_DIR" ]]; then
  ( cd "$SRC_DIR" && tar --exclude='./web/node_modules' --exclude='./web/.next' --exclude='./.env' --exclude='./backups' -cf - . ) | ( cd "$ORBIT_DIR" && tar -xf - )
fi
chmod 700 "$ORBIT_DIR/backups"
chmod +x "$ORBIT_DIR"/*.sh
ok "Projectbestanden in $ORBIT_DIR, back-ups in $ORBIT_DIR/backups"

# ── 4. Configuration & secrets ───────────────────────────────────────────────
step "Veilige configuratie en secrets genereren"
umask 077
sed -e "s|^ORBIT_PORT=.*|ORBIT_PORT=$ORBIT_PORT|" \
    -e "s|^ORBIT_BIND=.*|ORBIT_BIND=$ORBIT_BIND|" \
    -e "s|^ORBIT_SITE_URL=.*|ORBIT_SITE_URL=$SITE_URL|" \
    -e "s|^ORBIT_TRUST_PROXY=.*|ORBIT_TRUST_PROXY=$TRUST_PROXY|" \
    -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(rand_hex 24)|" \
    -e "s|^ORBIT_SESSION_SECRET=.*|ORBIT_SESSION_SECRET=$(rand_hex 32)|" \
    "$ORBIT_DIR/.env.example" > "$ORBIT_DIR/.env"
chmod 600 "$ORBIT_DIR/.env"
umask 022
ok ".env aangemaakt met willekeurige wachtwoorden (rechten 600)"

# ── 5. Build images ──────────────────────────────────────────────────────────
step "Docker-images bouwen (dit duurt enkele minuten)"
compose build >&3 2>&1 || die "Bouwen mislukt. Bekijk het logbestand."
ok "Images orbit-web en orbit-tools gebouwd"

# ── 6. Database ──────────────────────────────────────────────────────────────
step "Database initialiseren"
compose up -d db >&3 2>&1
for i in $(seq 1 60); do
  [[ "$(docker inspect -f '{{.State.Health.Status}}' orbit-db 2>/dev/null)" == "healthy" ]] && break
  sleep 2; [[ $i == 60 ]] && die "De database werd niet gezond."
done
ok "PostgreSQL 16 draait (container orbit-db, volume orbit_db)"

# ── 7 + 8. Migrations & initial data ─────────────────────────────────────────
step "Database-migraties uitvoeren"
compose run --rm --no-deps migrate npx --no-install prisma migrate deploy >&3 2>&1 || die "Migraties mislukt."
ok "Schema up-to-date"
step "Initiële producten en inhoud toevoegen"
compose run --rm --no-deps migrate node prisma/seed.mjs >&3 2>&1 || die "Initiële gegevens laden mislukt."
ok "12 productconcepten, categorieën, landen/btw, juridische sjablonen en inhoud geladen"

# ── 9. Administrator ─────────────────────────────────────────────────────────
step "Administratoraccount configureren"
ADMIN_EMAIL="${ORBIT_ADMIN_EMAIL:-}"
while [[ ! "$ADMIN_EMAIL" =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]]; do
  [[ "$NONINTERACTIVE" == "1" ]] && die "Geef ORBIT_ADMIN_EMAIL op."
  ADMIN_EMAIL="$(ask "E-mailadres van de beheerder:" "")"
done
ADMIN_PASSWORD="${ORBIT_ADMIN_PASSWORD:-}"
if [[ -z "$ADMIN_PASSWORD" && "$NONINTERACTIVE" != "1" ]]; then
  ADMIN_PASSWORD="$(ask_secret "Wachtwoord (min. 12 tekens, leeg = veilig wachtwoord genereren):")"
fi
admin_out="$(compose run --rm --no-deps -e ORBIT_ADMIN_EMAIL="$ADMIN_EMAIL" -e ORBIT_ADMIN_PASSWORD="$ADMIN_PASSWORD" migrate node scripts/create-admin.mjs 2>&3)" || die "Beheerder aanmaken mislukt (wachtwoord minstens 12 tekens?)."
GENERATED_PASSWORD="$(printf '%s\n' "$admin_out" | sed -n 's/^GENERATED_PASSWORD=//p')"
ok "Beheerder $ADMIN_EMAIL is klaar"

# ── 10. Start ────────────────────────────────────────────────────────────────
step "Website starten"
compose up -d >&3 2>&1 || die "Starten mislukt."
ok "Containers orbit-web, orbit-worker en orbit-db draaien (automatische herstart ingeschakeld)"

# ── 11. Health ───────────────────────────────────────────────────────────────
step "Healthchecks uitvoeren"
health_url="http://127.0.0.1:$ORBIT_PORT/api/health"
for i in $(seq 1 60); do
  if curl -fsS "$health_url" >/dev/null 2>&1 || docker exec orbit-web node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then break; fi
  sleep 2; [[ $i == 60 ]] && die "De website antwoordt niet op $health_url"
done
ok "Website en database gezond"
curl -fsS "http://127.0.0.1:$ORBIT_PORT/" -o /dev/null 2>/dev/null && ok "Homepage antwoordt" || warn "Homepage niet bereikbaar via curl (controleer firewall/bind-adres)"

# ── 12. Summary ──────────────────────────────────────────────────────────────
step "Installatiegegevens"
cat <<INFO

  ${c_green}Orbit 1.0 is geïnstalleerd.${c_off}

  Website        $SITE_URL
  Lokaal         http://127.0.0.1:$ORBIT_PORT
  Admin Center   $SITE_URL/admin
  Beheerder      $ADMIN_EMAIL
INFO
if [[ -n "$GENERATED_PASSWORD" ]]; then
  printf "  Wachtwoord     %s\n  ${c_yellow}Bewaar dit wachtwoord nu veilig; het wordt nergens opgeslagen.${c_off}\n" "$GENERATED_PASSWORD"
fi
cat <<INFO

  Installatiemap $ORBIT_DIR   (configuratie: $ORBIT_DIR/.env)
  Back-ups       sudo bash $ORBIT_DIR/backup.sh
  Updaten        sudo bash $ORBIT_DIR/update.sh
  Logs           docker compose -f $ORBIT_DIR/docker-compose.yml logs -f web

  Volgende stappen:
   1. Log in op het Admin Center en activeer tweestapsverificatie (Account → Beveiliging).
   2. Vul de bedrijfsgegevens in (Admin → Instellingen) en laat de juridische pagina's controleren.
   3. Online betalingen staan uit. Zie README.md om Stripe of Mollie te activeren.

INFO
trap - ERR
