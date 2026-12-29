#!/usr/bin/env bash
# Mutation-tests the plugin's PHP with mutants picked by hand, on copies of the plugin in one
# container, so the working files are only read.
# Usage: bin/mutate-docker.sh <mutants-dir> [phpunit args...]
# Each file in <mutants-dir> is a patch holding one mutant, with paths from the plugin's folder, as
# `git diff --relative` writes them. Prints killed, survived or invalid for each.
# Exits 0 when every mutant was killed, 1 when any survived or was invalid, and 2 when it couldn't
# judge them all.
set -euo pipefail

stop() {
  echo "$*" >&2
  exit 2
}

[ $# -ge 1 ] || stop "Usage: bin/mutate-docker.sh <mutants-dir> [phpunit args...]"
MUTANTS=$1
shift
[ -d "$MUTANTS" ] || stop "No folder at $MUTANTS"
[ -n "$(find "$MUTANTS/" -maxdepth 1 -type f ! -name '.*')" ] || stop "No mutants in $MUTANTS"

NET=bdt-mutate
DB=bdt-mutate-mysql
PHP=bdt-mutate-php
# shellcheck source-path=SCRIPTDIR source=docker-setup.sh
. "$(dirname "${BASH_SOURCE[0]}")/docker-setup.sh"

cleanup() {
  docker rm -fv "$PHP" >/dev/null 2>&1 || true
  remove_mysql
}
cleanup
trap cleanup EXIT

# Test runs start here: a new copy of the plugin and an empty database, so nothing a mutant did
# reaches the next one.
# shellcheck disable=SC2016
FRESH='
  set -euo pipefail
  sql() { mysql -h "$DB_HOST" -u root --password=root -e "$1" >/dev/null; }
  cd /
  rm -rf /pkg /results.xml
  cp -a /original /pkg
  cd /pkg
  sql "DROP DATABASE IF EXISTS wordpress_test; CREATE DATABASE wordpress_test"
'

# shellcheck disable=SC2016
BASELINE=$FRESH'
  ./vendor/bin/phpunit --log-junit /results.xml "$@" >&2
  php -r "
    \$all = file_exists(\"/results.xml\") ? simplexml_load_file(\"/results.xml\")->testsuite : null;
    echo \$all ? \$all[\"tests\"] - \$all[\"skipped\"] : 0;
  "
'

# Prints the verdict. A failure here is never a verdict: it means the container or MySQL has gone.
# shellcheck disable=SC2016
JUDGE=$FRESH'
  invalid() { echo "invalid ($1)"; exit; }
  cat > /mutant.patch
  git apply --recount /mutant.patch 2>/apply.txt || invalid "$(head -n 1 /apply.txt)"
  git apply --recount --numstat -z /mutant.patch | cut -z -f 3 > /changed.txt
  while IFS= read -r -d "" file; do
    case $file in *.php) php -l "$file" >/dev/null 2>&1 || invalid "PHP syntax error in $file" ;; esac
  done < /changed.txt

  verdict=survived
  ./vendor/bin/phpunit "$@" >/dev/null 2>&1 </dev/null || verdict=killed
  sql "SELECT 1"
  echo "$verdict"
'

build_image
start_mysql

docker run -d --init --name "$PHP" --network "$NET" -e DB_HOST="$DB" \
  -v "$WP_VOLUME:/wp:ro" -w / "$IMAGE" sleep infinity >/dev/null
docker cp -q "$PKG/." "$PHP:/original"
docker exec -w /original "$PHP" bash -c 'cp -a /wp/. /tmp/;'"$INSTALL"

ran=$(docker exec "$PHP" bash -c "$BASELINE" phpunit "$@") ||
  stop "The tests fail without a mutant, so none was judged"
[ "$ran" -gt 0 ] || stop "No tests ran, so no mutant was judged"
echo "$ran tests pass without a mutant"

killed=0 survived=0 invalid=0
for mutant in "$MUTANTS"/*; do
  [ -f "$mutant" ] || continue
  name=$(basename "$mutant")
  verdict=$(docker exec -i "$PHP" bash -c "$JUDGE" phpunit "$@" <"$mutant") ||
    stop "Stopped at $name: the PHP container or MySQL has gone"
  case $verdict in
    killed) killed=$((killed + 1)) ;;
    survived) survived=$((survived + 1)) ;;
    invalid*) invalid=$((invalid + 1)) ;;
    *) stop "Stopped at $name: no verdict" ;;
  esac
  echo "$verdict: $name"
done

echo "$killed killed, $survived survived, $invalid invalid"
[ $((survived + invalid)) -eq 0 ]
