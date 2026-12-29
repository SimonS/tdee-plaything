<?php

class FilmDetailsTest extends \WP_UnitTestCase
{
    use \bdt\CapturesErrorLog;
    use \bdt\FakesTmdb;
    use \bdt\ServesLetterboxdFeed;

    private const TV_DETAILS = [
        'tmdb_id' => 291926,
        'poster' => 'https://image.tmdb.org/t/p/w154/the-mortician.jpg',
        'runtime' => 0,
        'original_language' => 'en',
    ];

    private const FEED_FILMS = ['nina-conti-her-masters-voice', 'over-the-moon-2020', 'finding-nemo', 'despicable-me', 'the-mortician-2025'];

    private function import_from_feed($film)
    {
        $this->serve_letterboxd_feed();
        foreach (array_diff(self::FEED_FILMS, [$film]) as $already_imported) {
            $this->film(['review_link' => "https://letterboxd.com/simonscarfe/film/$already_imported/"]);
        }

        do_action('bdt_add_new_films');

        return get_posts([
            'post_type' => 'bdt_film',
            'fields' => 'ids',
            'meta_key' => 'review_link',
            'meta_value' => "https://letterboxd.com/simonscarfe/film/$film/",
        ])[0];
    }

    private function film($meta)
    {
        return self::factory()->post->create(['post_type' => 'bdt_film', 'meta_input' => $meta]);
    }

    private function assert_details($expected, $film)
    {
        $this->assertEquals($expected, [
            'tmdb_id' => get_post_meta($film, 'tmdb_id', true),
            'poster' => get_post_meta($film, 'poster', true),
            'runtime' => get_post_meta($film, 'runtime', true),
            'original_language' => get_post_meta($film, 'original_language', true),
        ]);
    }

    public function test_importing_a_film_stores_its_details_with_one_call()
    {
        $film = $this->import_from_feed('finding-nemo');

        $this->assert_details([
            'tmdb_id' => 12,
            'poster' => 'https://image.tmdb.org/t/p/w154/finding-nemo.jpg',
            'runtime' => 100,
            'original_language' => 'en',
        ], $film);
        $this->assertSame(['movie/12'], $this->tmdb_requests);
    }

    public function test_importing_a_film_without_an_id_searches_for_it()
    {
        $film = $this->import_from_feed('over-the-moon-2020');

        $this->assert_details([
            'tmdb_id' => 560050,
            'poster' => 'https://image.tmdb.org/t/p/w154/over-the-moon.jpg',
            'runtime' => 95,
            'original_language' => 'en',
        ], $film);
        $this->assertSame(['search/movie', 'movie/560050'], $this->tmdb_requests);
    }

    public function test_importing_a_tv_programme_stores_the_details_of_its_tv_entry()
    {
        $programme = $this->import_from_feed('the-mortician-2025');

        $this->assertSame('tv', get_post_meta($programme, 'tmdb_type', true));
        $this->assert_details(self::TV_DETAILS, $programme);
        $this->assertSame(['tv/291926'], $this->tmdb_requests);
    }

    public function test_filling_in_one_film_replaces_its_details_from_a_tv_entry()
    {
        $programme = $this->film(['film_title' => 'Jaws', 'year' => 1975]);
        bdt_fill_in_film_details($programme);
        update_post_meta($programme, 'tmdb_type', 'tv');
        update_post_meta($programme, 'tmdb_id', 291926);

        bdt_fill_in_film_details($programme);

        $this->assert_details(self::TV_DETAILS, $programme);
    }

    public static function tmdb_failures()
    {
        return [
            'no answer' => [new WP_Error('http_request_failed', 'cURL error 28: Operation timed out'), 'cURL error 28: Operation timed out'],
            'an error status' => [['response' => ['code' => 503], 'body' => '{}'], 'TMDB answered 503'],
            'a page in place of JSON' => [['response' => ['code' => 200], 'body' => '<html>'], 'TMDB answered 200 without JSON'],
        ];
    }

    /** @dataProvider tmdb_failures */
    public function test_a_film_imported_while_tmdb_fails_gets_its_details_on_the_next_run($failure, $message)
    {
        $this->tmdb_failure = $failure;
        [$film, $logged] = $this->capture_error_log(fn() => $this->import_from_feed('finding-nemo'));

        $this->assert_details(['tmdb_id' => 12, 'poster' => '', 'runtime' => '', 'original_language' => ''], $film);
        $this->assertStringContainsString("bdt_film $film: could not fetch its TMDB details: $message", $logged);

        $this->tmdb_failure = null;
        do_action('bdt_add_new_films');

        $this->assert_details([
            'tmdb_id' => 12,
            'poster' => 'https://image.tmdb.org/t/p/w154/finding-nemo.jpg',
            'runtime' => 100,
            'original_language' => 'en',
        ], $film);
    }

    public function test_the_import_carries_on_after_a_failed_search()
    {
        $this->tmdb_failure = new WP_Error('http_request_failed', 'cURL error 28: Operation timed out');

        $this->serve_letterboxd_feed();

        [, $logged] = $this->capture_error_log(fn() => do_action('bdt_add_new_films'));

        $this->assertCount(5, get_posts(['post_type' => 'bdt_film', 'numberposts' => -1]));
        $this->assertSame(5, substr_count($logged, 'could not fetch its TMDB details'));
    }

    public function test_a_film_without_an_id_is_not_searched_for_again_on_the_next_run()
    {
        $this->tmdb_failure = new WP_Error('http_request_failed', 'cURL error 28: Operation timed out');
        [$film] = $this->capture_error_log(fn() => $this->import_from_feed('over-the-moon-2020'));
        $this->assertFalse(metadata_exists('post', $film, 'tmdb_id'));
        $this->tmdb_requests = [];

        do_action('bdt_add_new_films');

        $this->assertSame([], $this->tmdb_requests);
    }

    public function test_the_import_asks_again_for_every_film_with_an_id_and_no_details()
    {
        $this->film(['tmdb_id' => 578]);
        $this->film(['tmdb_id' => 597]);

        $this->import_from_feed('finding-nemo');

        $this->assertEqualsCanonicalizing(['movie/578', 'movie/597', 'movie/12'], $this->tmdb_requests);
    }

    public function test_the_import_only_asks_again_for_films_with_an_id_and_no_details()
    {
        $this->import_from_feed('finding-nemo');
        $this->tmdb_requests = [];

        do_action('bdt_add_new_films');

        $this->assertSame([], $this->tmdb_requests);
    }

    public function test_a_film_without_a_poster_or_runtime_is_only_looked_up_once()
    {
        $film = $this->film(['tmdb_id' => 13]);
        $this->import_from_feed('finding-nemo');
        do_action('bdt_add_new_films');

        $this->assert_details(['tmdb_id' => 13, 'poster' => '', 'runtime' => 0, 'original_language' => 'fr'], $film);
        $this->assertSame(['movie/13', 'movie/12'], $this->tmdb_requests);
    }

    public function test_filling_in_finds_a_film_that_has_no_id()
    {
        $jaws = $this->film(['film_title' => 'Jaws', 'year' => 1975]);

        $report = bdt_fill_in_film_details();

        $this->assertSame(['filled' => [$jaws => 'Jaws'], 'not_found' => [], 'failed' => [], 'changed' => []], $report);
        $this->assert_details([
            'tmdb_id' => 578,
            'poster' => 'https://image.tmdb.org/t/p/w154/s2xcqSFfT6F7ZXHxowjxfG0yisT.jpg',
            'runtime' => 124,
            'original_language' => 'en',
        ], $jaws);
    }

    public function test_an_id_found_by_searching_is_a_movies()
    {
        $jaws = $this->film(['film_title' => 'Jaws', 'year' => 1975, 'tmdb_type' => 'tv']);

        bdt_fill_in_film_details($jaws);

        $this->assertSame('movie', get_post_meta($jaws, 'tmdb_type', true));
        $this->assertSame(['search/movie', 'movie/578'], $this->tmdb_requests);
    }

    public function test_filling_in_covers_every_film_drafts_included()
    {
        $films = self::factory()->post->create_many(11, [
            'post_type' => 'bdt_film',
            'meta_input' => ['film_title' => 'Jaws', 'year' => 1975],
        ]);
        wp_update_post(['ID' => $films[0], 'post_status' => 'draft']);

        $this->assertEqualsCanonicalizing($films, array_keys(bdt_fill_in_film_details()['filled']));
    }

    public function test_filling_in_leaves_a_film_with_details_alone()
    {
        $this->film(['film_title' => 'Jaws', 'year' => 1975]);
        bdt_fill_in_film_details();
        $this->tmdb_requests = [];

        $this->assertSame(['filled' => [], 'not_found' => [], 'failed' => [], 'changed' => []], bdt_fill_in_film_details());
        $this->assertSame([], $this->tmdb_requests);
    }

    public function test_filling_in_reports_a_film_it_cannot_find()
    {
        $unknown = $this->film(['film_title' => 'fdssfdsf', 'year' => 1982]);

        $this->assertSame(
            ['filled' => [], 'not_found' => [$unknown => 'fdssfdsf'], 'failed' => [], 'changed' => []],
            bdt_fill_in_film_details()
        );
        $this->assertFalse(metadata_exists('post', $unknown, 'tmdb_id'));
    }

    public function test_filling_in_reports_a_film_whose_id_tmdb_does_not_have()
    {
        $unknown = $this->film(['film_title' => 'Jaws', 'year' => 1975, 'tmdb_id' => 999]);
        $this->tmdb_failure = ['response' => ['code' => 404], 'body' => '{"status_code":34}'];

        $this->assertSame(
            ['filled' => [], 'not_found' => [$unknown => 'Jaws'], 'failed' => [], 'changed' => []],
            bdt_fill_in_film_details()
        );
    }

    public function test_filling_in_carries_on_after_an_http_error()
    {
        $rejected = $this->film(['film_title' => 'invalid-api-key', 'year' => 2020]);
        $jaws = $this->film(['film_title' => 'Jaws', 'year' => 1975]);
        $also_rejected = $this->film(['film_title' => 'invalid-api-key', 'year' => 2020]);

        [$report, $logged] = $this->capture_error_log(fn() => bdt_fill_in_film_details());

        $this->assertSame([$jaws => 'Jaws'], $report['filled']);
        $this->assertEquals([$rejected => 'invalid-api-key', $also_rejected => 'invalid-api-key'], $report['failed']);
        $this->assertStringContainsString("bdt_film $rejected: could not fetch its TMDB details: TMDB answered 401", $logged);
    }

    public function test_filling_in_one_film_replaces_its_details_from_its_corrected_id()
    {
        $film = $this->film(['film_title' => 'Jaws', 'year' => 1975]);
        $this->film(['film_title' => 'Titanic', 'year' => 1997]);
        bdt_fill_in_film_details($film);
        update_post_meta($film, 'tmdb_id', '597');

        $this->assertSame([$film => 'Jaws'], bdt_fill_in_film_details($film)['filled']);
        $this->assert_details([
            'tmdb_id' => 597,
            'poster' => 'https://image.tmdb.org/t/p/w154/9xjZS2rlVxm8SFx8kPC3aIGCOYQ.jpg',
            'runtime' => 194,
            'original_language' => 'en',
        ], $film);
        $this->assertSame(['search/movie', 'movie/578', 'movie/597'], $this->tmdb_requests);
    }

    public function test_filling_in_one_film_ignores_the_id_of_anything_else()
    {
        $post = self::factory()->post->create();

        $this->assertSame([], bdt_fill_in_film_details($post)['filled']);
        $this->assertSame([], $this->tmdb_requests);
    }

    public function test_filling_in_reports_the_films_whose_details_differ_from_the_cached_ones()
    {
        $this->film(['film_title' => 'Jaws', 'year' => 1975]);
        $titanic = $this->film(['film_title' => 'Titanic', 'year' => 1997]);
        \bdt\fetchMovieMetaData('Jaws', 1975);
        \bdt\fetchMovieMetaData('Titanic', 1997);
        update_post_meta($titanic, 'tmdb_id', 578);

        $this->assertSame([$titanic => [
            'title' => 'Titanic',
            'cached' => [
                'runtime' => 194,
                'original_language' => 'en',
                'image' => 'https://image.tmdb.org/t/p/w154/9xjZS2rlVxm8SFx8kPC3aIGCOYQ.jpg',
            ],
            'stored' => [
                'runtime' => 124,
                'original_language' => 'en',
                'image' => 'https://image.tmdb.org/t/p/w154/s2xcqSFfT6F7ZXHxowjxfG0yisT.jpg',
            ],
        ]], bdt_fill_in_film_details()['changed']);
    }

    public function test_filling_in_again_reports_the_same_differences()
    {
        $this->film(['film_title' => 'Titanic', 'year' => 1997, 'tmdb_id' => 578]);
        \bdt\fetchMovieMetaData('Titanic', 1997);
        $first = bdt_fill_in_film_details();

        $second = bdt_fill_in_film_details();

        $this->assertCount(1, $first['changed']);
        $this->assertSame($first['changed'], $second['changed']);
        $this->assertSame([], $second['filled']);
    }

    public function test_filling_in_does_not_report_a_failed_film_as_changed()
    {
        $jaws = $this->film(['film_title' => 'Jaws', 'year' => 1975]);
        \bdt\fetchMovieMetaData('Jaws', 1975);
        $this->tmdb_failure = new WP_Error('http_request_failed', 'cURL error 28: Operation timed out');

        [$report] = $this->capture_error_log(fn() => bdt_fill_in_film_details());

        $this->assertSame(['filled' => [], 'not_found' => [], 'failed' => [$jaws => 'Jaws'], 'changed' => []], $report);
    }

    public function test_the_id_can_be_corrected_over_rest_and_the_details_read()
    {
        bdt_register_film_watch();
        $film = $this->film(['film_title' => 'Jaws', 'year' => 1975]);
        bdt_fill_in_film_details();
        wp_set_current_user(self::factory()->user->create(['role' => 'editor']));

        $request = new WP_REST_Request('POST', "/wp/v2/bdt_film_watch/$film");
        $request->set_param('meta', ['tmdb_id' => 597, 'tmdb_type' => 'tv']);
        $meta = rest_do_request($request)->get_data()['meta'];

        $this->assertSame(597, $meta['tmdb_id']);
        $this->assertSame('tv', $meta['tmdb_type']);
        $this->assertSame('https://image.tmdb.org/t/p/w154/s2xcqSFfT6F7ZXHxowjxfG0yisT.jpg', $meta['poster']);
        $this->assertSame(124, $meta['runtime']);
        $this->assertSame('en', $meta['original_language']);
    }
}
