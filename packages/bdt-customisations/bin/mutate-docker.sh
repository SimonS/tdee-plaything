#!/usr/bin/env bash
# Mutation-tests the plugin's PHP with mutants picked by hand, on copies of the plugin in one
# container, so the working files are only read. Infection, the standard tool, hasn't been tried
# with PHPUnit 9 and the WordPress test suite.
# Usage: bin/mutate-docker.sh <mutants-dir> [phpunit args...]
# Each file in <mutants-dir> is a patch holding one mutant, as bin/write-mutants.mjs writes them.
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

NET=bdt-mutate-$$
DB=$NET-mysql
PHP=$NET-php
judged_all=

remove_containers() {
  docker rm -fv "$PHP" >/dev/null 2>&1 || true
  remove_mysql
}

cleanup() {
  remove_containers
  if [ -z "$judged_all" ]; then
    sleep 1
    remove_containers
    exit 2
  fi
}

trap 'exit 2' EXIT
# shellcheck source-path=SCRIPTDIR source=docker-setup.sh
. "$(dirname "${BASH_SOURCE[0]}")/docker-setup.sh"
trap cleanup EXIT
trap 'exit 2' INT

stop_tests_without_mysql() {
  docker wait "$DB" && docker rm -f "$PHP"
}

# shellcheck disable=SC2016
KEEP_ORIGINALS_SCRIPT='
  rm -rf /tmp/*.tar.gz /tmp/wordpress-tests-lib/*/.svn
  mkdir /originals
  mv /pkg /tmp /originals/
'

# shellcheck disable=SC2016
RESET_SCRIPT='
  set -euo pipefail
  sql() { mysql -h "$DB_HOST" -u root --password=root -e "$1" >/dev/null; }
  tests_run() {
    php -r "
      \$all = file_exists(\"/results.xml\") ? simplexml_load_file(\"/results.xml\")->testsuite : null;
      echo \$all ? \$all[\"tests\"] - \$all[\"skipped\"] : 0;
    "
  }
  rm -rf /pkg /tmp /results.xml
  cp -a /originals/. /
  cd /pkg
  sql "DROP DATABASE IF EXISTS wordpress_test; CREATE DATABASE wordpress_test"
'

# shellcheck disable=SC2016
BASELINE_SCRIPT=$RESET_SCRIPT'
  ./vendor/bin/phpunit --log-junit /results.xml "$@" >&2
  tests_run
'

# shellcheck disable=SC2016
JUDGE_SCRIPT=$RESET_SCRIPT'
  invalid() { echo "invalid ($1)"; exit; }
  cat > /mutant.patch
  git apply --recount /mutant.patch 2>/apply.txt || invalid "$(head -n 1 /apply.txt)"
  git apply --recount --numstat -z /mutant.patch | cut -z -f 3 > /changed.txt
  while IFS= read -r -d "" file; do
    case $file in *.php) php -l "$file" >/dev/null 2>&1 || invalid "PHP syntax error in $file" ;; esac
  done < /changed.txt

  status=0
  ./vendor/bin/phpunit --log-junit /results.xml "$@" >/dev/null 2>&1 </dev/null || status=$?
  sql "SELECT 1"
  case $status in
    0) [ "$(tests_run)" = "$TESTS" ] || invalid "it ended the tests early"; echo survived ;;
    1 | 2 | 255) echo killed ;;
    *) echo "phpunit was stopped, with status $status" >&2; exit 1 ;;
  esac
'

build_image
start_mysql

docker run -d --init --name "$PHP" --network "$NET" -e DB_HOST="$DB" \
  -v "$WP_VOLUME:/wp:ro" -w / "$IMAGE" sleep infinity >/dev/null
stop_tests_without_mysql >/dev/null 2>&1 &
docker cp -q "$PKG/." "$PHP:/pkg"
docker exec "$PHP" bash -c 'cp -a /wp/. /tmp/; cd /pkg;'"$INSTALL_SCRIPT"'cd /;'"$KEEP_ORIGINALS_SCRIPT"

ran=$(docker exec "$PHP" bash -c "$BASELINE_SCRIPT" phpunit "$@") ||
  stop "The tests fail without a mutant, so none was judged"
[ "$ran" -gt 0 ] || stop "No tests ran, so no mutant was judged"
echo "$ran tests pass without a mutant"

killed=0 survived=0 invalid=0
for mutant in "$MUTANTS"/*; do
  [ -f "$mutant" ] || continue
  name=$(basename "$mutant")
  verdict=$(docker exec -i -e TESTS="$ran" "$PHP" bash -c "$JUDGE_SCRIPT" phpunit "$@" <"$mutant") ||
    stop "Stopped at $name without judging it: lost the test run, its container or MySQL"
  case $verdict in
    killed) killed=$((killed + 1)) ;;
    survived) survived=$((survived + 1)) ;;
    invalid*) invalid=$((invalid + 1)) ;;
    *) stop "Stopped at $name: no verdict" ;;
  esac
  echo "$verdict: $name"
done
judged_all=yes

echo "$killed killed, $survived survived, $invalid invalid"
[ $((survived + invalid)) -eq 0 ]
