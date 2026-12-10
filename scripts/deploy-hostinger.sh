#!/usr/bin/env bash
# Publie le site France Cleantech Industries sur son hébergement Hostinger (FTPS).
#
#   scripts/deploy-hostinger.sh --dry-run      construit et liste ce qui changerait
#   scripts/deploy-hostinger.sh                construit, sauvegarde, envoie, vérifie
#   scripts/deploy-hostinger.sh --rollback <dossier de déploiement>
#
# N'envoie que les fichiers nouveaux ou modifiés. Ne supprime rien en ligne,
# sauf lors d'un retour arrière (fichiers ajoutés par le déploiement annulé).
# Identifiants hors dépôt : $FCI_HOSTINGER_CONF (host, user, password).
set -euo pipefail

CONF="${FCI_HOSTINGER_CONF:-$HOME/.config/fci-hostinger}"
STATE="${FCI_HOSTINGER_STATE:-$HOME/Backups/fci-hostinger}"
REMOTE_DIR="domains/france-cleantech-industries.com/public_html"
SITE_URL="https://france-cleantech-industries.com"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist"
CACHE="$STATE/live-cache"

MODE="deploy"
ALLOW_DIRTY=0
ROLLBACK_DIR=""
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) MODE="dry-run" ;;
    --allow-dirty) ALLOW_DIRTY=1 ;;
    --rollback) MODE="rollback"; ROLLBACK_DIR="${2:?dossier de déploiement attendu}"; shift ;;
    -h|--help) sed -n '2,11p' "$0"; exit 0 ;;
    *) echo "Option inconnue : $1" >&2; exit 2 ;;
  esac
  shift
done

die() { echo "ÉCHEC : $*" >&2; exit 1; }

for f in host user password; do
  [ -s "$CONF/$f" ] || die "identifiant manquant : $CONF/$f"
done
HOST="$(cat "$CONF/host")"
FTP_USER="$(cat "$CONF/user")"

# Le certificat est un *.hstgr.io servi sur une IP : on vérifie la chaîne et
# le domaine Hostinger avant d'envoyer le mot de passe.
check_tls() {
  local out
  out="$(echo | timeout 20 openssl s_client -starttls ftp -connect "$HOST:21" \
    -verify_return_error -verify_hostname ftp.hstgr.io 2>&1 || true)"
  grep -q "Verify return code: 0 (ok)" <<<"$out" \
    || die "certificat FTP non vérifié (chaîne ou domaine *.hstgr.io)"
}

ftp() {
  LFTP_PASSWORD="$(cat "$CONF/password")" lftp -c "
    set ftp:ssl-force true; set ftp:ssl-protect-data true;
    set ssl:verify-certificate false; set net:timeout 20; set net:max-retries 2;
    set cmd:fail-exit true;
    open --env-password -u '$FTP_USER' '$HOST';
    $1"
}

refresh_cache() {
  mkdir -p "$CACHE"
  ftp "mirror --delete --parallel=4 --exclude-glob *.zip '$REMOTE_DIR' '$CACHE'" >/dev/null
}

url_for() {
  local p="$1"
  case "$p" in
    index.html) echo "$SITE_URL/" ;;
    */index.html) echo "$SITE_URL/${p%index.html}" ;;
    *) echo "$SITE_URL/$p" ;;
  esac
}

# Vérifie en HTTPS que chaque fichier servi correspond à la référence locale.
verify_live() {
  local ref_dir="$1" list="$2" ko=0 p want got i
  while IFS= read -r p; do
    [ -n "$p" ] || continue
    want="$(sha256sum "$ref_dir/$p" | cut -d' ' -f1)"
    got=""
    for i in 1 2 3 4 5; do
      got="$(curl -fsS -m 20 -H 'Cache-Control: no-cache' "$(url_for "$p")" | sha256sum | cut -d' ' -f1 || true)"
      [ "$got" = "$want" ] && break
      sleep 3
    done
    if [ "$got" = "$want" ]; then echo "  OK  $p"; else echo "  KO  $p"; ko=1; fi
  done <"$list"
  return $ko
}

upload_list() {
  # $1 dossier source local, $2 liste de chemins relatifs ; ressources avant HTML.
  local src="$1" list="$2" cmds="" p dir
  while IFS= read -r p; do
    [ -n "$p" ] || continue
    dir="$(dirname "$p")"
    [ "$dir" = "." ] && dir="" || dir="/$dir"
    cmds+="mkdir -p -f '$REMOTE_DIR$dir'; put -O '$REMOTE_DIR$dir' '$src/$p';"$'\n'
  done < <(grep -v '\.html$' "$list" || true; grep '\.html$' "$list" || true)
  if [ -n "$cmds" ]; then ftp "$cmds"; fi
}

command -v lftp >/dev/null || die "lftp absent"
check_tls

if [ "$MODE" = "rollback" ]; then
  [ -f "$ROLLBACK_DIR/changed.txt" ] || die "dossier de déploiement invalide : $ROLLBACK_DIR"
  echo "Retour arrière vers l'état d'avant $(basename "$ROLLBACK_DIR")"
  upload_list "$ROLLBACK_DIR/old" "$ROLLBACK_DIR/changed.txt"
  while IFS= read -r p; do
    [ -n "$p" ] && ftp "rm -f '$REMOTE_DIR/$p'" && echo "  retiré  $p"
  done <"$ROLLBACK_DIR/added.txt"
  refresh_cache
  verify_live "$ROLLBACK_DIR/old" "$ROLLBACK_DIR/changed.txt" || die "vérification du retour arrière"
  echo "Retour arrière terminé."
  exit 0
fi

cd "$ROOT"
if [ "$MODE" = "deploy" ] && [ "$ALLOW_DIRTY" -eq 0 ] && [ -n "$(git status --porcelain)" ]; then
  die "modifications non commitées ; committer d'abord (ou --allow-dirty)"
fi

echo "Construction…"
BASE_PATH=/ SITE_URL="$SITE_URL" npm run build --silent >"$STATE/last-build.log" 2>&1 \
  || die "construction (voir $STATE/last-build.log)"

echo "Lecture de l'état en ligne…"
refresh_cache

work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
: >"$work/changed.txt"; : >"$work/added.txt"
while IFS= read -r p; do
  if [ ! -f "$CACHE/$p" ]; then echo "$p" >>"$work/added.txt"
  elif ! cmp -s "$DIST/$p" "$CACHE/$p"; then echo "$p" >>"$work/changed.txt"
  fi
done < <(cd "$DIST" && find . -type f | sed 's#^\./##' | sort)

n_changed=$(wc -l <"$work/changed.txt"); n_added=$(wc -l <"$work/added.txt")
if [ "$n_changed" -eq 0 ] && [ "$n_added" -eq 0 ]; then
  echo "Rien à publier : le site en ligne correspond déjà à la source ($(git rev-parse --short HEAD))."
  exit 0
fi
echo "Modifiés ($n_changed) :"; sed 's/^/  ~ /' "$work/changed.txt"
echo "Nouveaux ($n_added) :"; sed 's/^/  + /' "$work/added.txt"
[ "$MODE" = "dry-run" ] && { echo "(simulation : rien envoyé)"; exit 0; }

DEPLOY="$STATE/deploys/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$DEPLOY/old"
cp "$work/changed.txt" "$work/added.txt" "$DEPLOY/"
git describe --always --dirty >"$DEPLOY/commit"
while IFS= read -r p; do
  mkdir -p "$DEPLOY/old/$(dirname "$p")"; cp -p "$CACHE/$p" "$DEPLOY/old/$p"
done <"$work/changed.txt"
echo "Sauvegarde des versions remplacées : $DEPLOY"

cat "$work/changed.txt" "$work/added.txt" >"$work/all.txt"
echo "Envoi…"
upload_list "$DIST" "$work/all.txt"
refresh_cache

echo "Vérification en ligne :"
if ! verify_live "$DIST" "$work/all.txt"; then
  die "vérification en ligne ; retour arrière : $0 --rollback $DEPLOY"
fi
echo "Publié ($(cat "$DEPLOY/commit")). Retour arrière possible : $0 --rollback $DEPLOY"
