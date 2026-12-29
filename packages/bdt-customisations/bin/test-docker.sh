#!/usr/bin/env bash
# Runs the PHPUnit suite as CI's php-test job does: its PHP version, MySQL
# image and install-wp-tests.sh, none of which wp-env would match.
# Usage: bin/test-docker.sh [phpunit args...]
set -euo pipefail

NET=bdt-phpunit
DB=bdt-phpunit-mysql
# shellcheck source-path=SCRIPTDIR source=docker-setup.sh
. "$(dirname "${BASH_SOURCE[0]}")/docker-setup.sh"

remove_mysql
trap remove_mysql EXIT

build_image
start_mysql

docker run --rm --init --network "$NET" -e DB_HOST="$DB" \
  -v "$PKG:/pkg" -v "$WP_VOLUME:/tmp" -w /pkg "$IMAGE" bash -c "$INSTALL_SCRIPT"'
    ./vendor/bin/phpunit "$@"
  ' phpunit "$@"
