#!/usr/bin/env bash
# Runs PHP_CodeSniffer in the image bin/test-docker.sh builds, from the vendor/ it installs.
# Usage: bin/lint-docker.sh [phpcs args...]
set -euo pipefail

PKG=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
PHP_VERSION=$(sed -n "s/^ *php-version: *'\(.*\)' *$/\1/p" "$PKG/../../.github/workflows/test.yml")

docker run --rm -v "$PKG:/pkg:ro" -w /pkg "bdt-phpunit:php$PHP_VERSION" vendor/bin/phpcs -q "$@"
