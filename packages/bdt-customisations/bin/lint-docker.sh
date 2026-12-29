#!/usr/bin/env bash
# Runs PHP_CodeSniffer in the image bin/test-docker.sh builds, from the vendor/ it installs.
# Usage: bin/lint-docker.sh [phpcs args...]
set -euo pipefail

# shellcheck source-path=SCRIPTDIR source=docker-setup.sh
. "$(dirname "${BASH_SOURCE[0]}")/docker-setup.sh"

docker run --rm -v "$PKG:/pkg:ro" -w /pkg "$IMAGE" vendor/bin/phpcs -q "$@"
