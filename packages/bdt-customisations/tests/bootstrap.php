<?php

/**
 * PHPUnit bootstrap file
 *
 * @package Bdt_Customisations
 */

require_once 'vendor/yoast/phpunit-polyfills/phpunitpolyfills-autoload.php';
require_once 'vendor/dms/phpunit-arraysubset-asserts/assertarraysubset-autoload.php';

$_tests_dir = getenv('WP_TESTS_DIR');

if (! $_tests_dir) {
    $_tests_dir = rtrim(sys_get_temp_dir(), '/\\') . '/wordpress-tests-lib';
}

if (! file_exists($_tests_dir . '/includes/functions.php')) {
    echo "Could not find $_tests_dir/includes/functions.php, have you run bin/install-wp-tests.sh ?" . PHP_EOL; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
    exit(1);
}

// Give access to tests_add_filter() function.
require_once $_tests_dir . '/includes/functions.php';

/**
 * Manually load WPGraphQL and the plugin being tested.
 */
function _manually_load_plugin()
{
    require dirname(dirname(__FILE__)) . '/vendor/wpackagist-plugin/wp-graphql/wp-graphql.php';
    require dirname(dirname(__FILE__)) . '/bdt-customisation.php';
}

tests_add_filter('muplugins_loaded', '_manually_load_plugin');

// Start up the WP testing environment.
require $_tests_dir . '/includes/bootstrap.php';

// expect this to be defined in wp-config
define('TMDB_API_KEY', 'ABCDEFG');

require_once __DIR__ . '/captures-error-log.php';
require_once __DIR__ . '/fakes-tmdb.php';
require_once __DIR__ . '/serves-letterboxd-feed.php';
require_once __DIR__ . '/signs-in.php';
require_once __DIR__ . '/uses-fresh-graphql-schema.php';
