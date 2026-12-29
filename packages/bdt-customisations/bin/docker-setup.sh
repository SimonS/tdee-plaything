#!/usr/bin/env bash
# Sourced by the other Docker scripts here: the PHP image, MySQL and WordPress the tests run on,
# with the versions CI's php-test job uses.
# Callers that start MySQL set NET and DB, the names of its network and container. INSTALL_SCRIPT is
# for bash in the PHP container, in the plugin's folder, with DB_HOST set.

PKG=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
WORKFLOW=$PKG/../../.github/workflows/test.yml
# shellcheck disable=SC2034
WP_VOLUME=bdt-phpunit-wp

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

remove_mysql() {
  docker rm -fv "$DB" >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
}

build_image() {
  docker build -q -t "$IMAGE" --build-arg "PHP_VERSION=$PHP_VERSION" - >/dev/null <<'DOCKERFILE'
ARG PHP_VERSION
FROM php:${PHP_VERSION}-cli
RUN apt-get update \
 && apt-get install -y --no-install-recommends subversion git unzip default-mysql-client curl \
 && docker-php-ext-install mysqli \
 && rm -rf /var/lib/apt/lists/* \
 && printf '[client]\nssl-verify-server-cert=off\n' > /root/.my.cnf
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
DOCKERFILE
}

start_mysql() {
  docker network create "$NET" >/dev/null
  docker run -d --name "$DB" --network "$NET" -e MYSQL_ROOT_PASSWORD=root "$MYSQL_IMAGE" >/dev/null

  local tries=0
  until docker exec "$DB" mysqladmin ping -h 127.0.0.1 -u root --password=root >/dev/null 2>&1; do
    tries=$((tries + 1))
    if [ "$tries" -ge 60 ]; then
      echo "MySQL did not become ready" >&2
      exit 1
    fi
    sleep 2
  done
}

# shellcheck disable=SC2016,SC2034
INSTALL_SCRIPT='
  set -euo pipefail
  composer install --no-interaction --prefer-dist -q
  if ! out=$(bash bin/install-wp-tests.sh wordpress_test root root "$DB_HOST" latest 2>&1); then
    printf "%s\n" "$out" >&2
    exit 1
  fi
'
