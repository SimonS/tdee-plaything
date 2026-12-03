#!/usr/bin/env bash
# Runs the PHPUnit suite in Docker, with the PHP version and MySQL image that
# the php-test job in .github/workflows/test.yml uses.
# Usage: bin/test-docker.sh [phpunit args...]
set -euo pipefail

PKG=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
WORKFLOW=$PKG/../../.github/workflows/test.yml
NET=bdt-phpunit
DB=bdt-phpunit-mysql
WP_VOLUME=bdt-phpunit-wp

# Reads one value from the workflow, failing unless it appears exactly once.
workflow_value() {
  local matches
  matches=$(sed -n "s/^ *$1: *'\{0,1\}\([^' ]*\)'\{0,1\} *$/\1/p" "$WORKFLOW")
  if [ -z "$matches" ] || [ "$(printf '%s\n' "$matches" | wc -l)" -ne 1 ]; then
    echo "Expected exactly one '$1' in $WORKFLOW, found: ${matches:-none}" >&2
    exit 1
  fi
  printf '%s\n' "$matches"
}

PHP_VERSION=$(workflow_value php-version)
MYSQL_IMAGE=$(workflow_value image)
IMAGE=bdt-phpunit:php$PHP_VERSION

cleanup() {
  docker rm -f "$DB" >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
}
cleanup
trap cleanup EXIT

# The MariaDB client in Debian rejects MySQL's self-signed certificate.
docker build -q -t "$IMAGE" --build-arg "PHP_VERSION=$PHP_VERSION" - >/dev/null <<'EOF'
ARG PHP_VERSION
FROM php:${PHP_VERSION}-cli
RUN apt-get update \
 && apt-get install -y --no-install-recommends subversion git unzip default-mysql-client curl \
 && docker-php-ext-install mysqli \
 && rm -rf /var/lib/apt/lists/* \
 && printf '[client]\nssl-verify-server-cert=off\n' > /root/.my.cnf
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
EOF

docker network create "$NET" >/dev/null
docker run -d --name "$DB" --network "$NET" -e MYSQL_ROOT_PASSWORD=root "$MYSQL_IMAGE" >/dev/null

tries=0
until docker exec "$DB" mysqladmin ping -h 127.0.0.1 -u root --password=root >/dev/null 2>&1; do
  tries=$((tries + 1))
  if [ "$tries" -ge 60 ]; then
    echo "MySQL did not become ready" >&2
    exit 1
  fi
  sleep 2
done

# The WordPress core and test library land in the $WP_VOLUME volume, mounted
# at /tmp, so later runs skip the download.
docker run --rm --network "$NET" -e DB_HOST="$DB" \
  -v "$PKG:/pkg" -v "$WP_VOLUME:/tmp" -w /pkg "$IMAGE" bash -c '
    set -euo pipefail
    composer install --no-interaction --prefer-dist -q
    if ! out=$(bash bin/install-wp-tests.sh wordpress_test root root "$DB_HOST" latest 2>&1); then
      printf "%s\n" "$out" >&2
      exit 1
    fi
    ./vendor/bin/phpunit "$@"
  ' phpunit "$@"
