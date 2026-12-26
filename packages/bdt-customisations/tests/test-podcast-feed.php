<?php

namespace bdt;

class Test_Podcast_Feed extends \WP_UnitTestCase
{
    use CapturesErrorLog;

    private const FEED_URL = 'https://feeds.example.com/podcast.rss';
    private const FEED_WITHOUT_A_TITLE = '<rss version="2.0"><channel><image><url>https://images.example.com/untitled.jpg</url></image></channel></rss>';

    /**
     * @var \WP_REST_Server
     */
    private $server;

    public function setUp(): void
    {
        parent::setUp();

        bdt_register_podcast_listen();

        global $wp_rest_server;
        $this->server = $wp_rest_server = new \WP_REST_Server();
        do_action('rest_api_init');

        wp_set_current_user(self::factory()->user->create(['role' => 'administrator']));
    }

    private function serve_feed($response)
    {
        add_filter('pre_http_request', function ($preempt, $args, $url) use ($response) {
            return $url === self::FEED_URL ? $response : $preempt;
        }, 10, 3);
    }

    private function serve_feed_xml($body)
    {
        $this->serve_feed([
            'headers' => ['content-type' => 'application/rss+xml'],
            'body' => $body,
            'response' => ['code' => 200, 'message' => 'OK'],
            'cookies' => [],
            'filename' => null,
        ]);
    }

    private function post_listen()
    {
        $request = new \WP_REST_Request('POST', '/wp/v2/bdt_podcast_listen');
        $request->set_header('content-type', 'application/json');
        $request->set_body(wp_json_encode([
            'status' => 'publish',
            'meta' => [
                'podcast_title' => 'Ep. 72',
                'source_url' => 'https://example.com/episode-72.mp3',
                'feed_url' => self::FEED_URL,
            ],
        ]));

        return $this->server->dispatch($request);
    }

    private function update_listen($id)
    {
        $request = new \WP_REST_Request('POST', "/wp/v2/bdt_podcast_listen/$id");
        $request->set_header('content-type', 'application/json');
        $request->set_body(wp_json_encode(['meta' => ['podcast_title' => 'Ep. 72 (edited)']]));

        return $this->server->dispatch($request);
    }

    private function fail_feed_fetch()
    {
        $this->serve_feed(new \WP_Error('http_request_failed', 'cURL error 28: Operation timed out'));
    }

    public function test_saves_a_listen_whose_feed_cannot_be_fetched()
    {
        $this->fail_feed_fetch();

        [$response, $logged] = $this->capture_error_log(fn() => $this->post_listen());

        $this->assertEquals(201, $response->get_status());
        $id = $response->get_data()['id'];
        $this->assertEquals('publish', get_post_status($id));
        $this->assertSame('', get_post_meta($id, 'feed_title', true));
        $this->assertSame('', get_post_meta($id, 'feed_image', true));
        $this->assertStringContainsString("bdt_podcast $id", $logged);
        $this->assertStringContainsString('cURL error 28: Operation timed out', $logged);
        $this->assertStringNotContainsString('feeds.example.com', $logged);
    }

    public function failed_responses()
    {
        $response = fn($code, $body, $type = 'text/html') => [
            'headers' => ['content-type' => $type],
            'body' => $body,
            'response' => ['code' => $code, 'message' => ''],
            'cookies' => [],
            'filename' => null,
        ];

        return [
            'an unresolved host' => [
                new \WP_Error('http_request_failed', 'cURL error 6: Could not resolve host: Feeds.example.com'),
                'Could not resolve host: [feed host]',
            ],
            'a page that is not a feed' => [$response(200, '<html><body>Sign in</body></html>'), 'A feed could not be found at'],
            'a broken feed' => [$response(200, '<rss><channel>', 'application/rss+xml'), 'is invalid XML'],
            'an error status' => [$response(404, 'Not found'), '404'],
        ];
    }

    /**
     * @dataProvider failed_responses
     */
    public function test_logs_a_failed_fetch_without_the_feeds_url($response, $expected)
    {
        $this->serve_feed($response);

        [$listen, $logged] = $this->capture_error_log(fn() => $this->post_listen());

        $this->assertStringContainsString("bdt_podcast {$listen->get_data()['id']}: ", $logged);
        $this->assertStringContainsString($expected, $logged);
        $this->assertStringNotContainsStringIgnoringCase('feeds.example.com', $logged);
        $this->assertStringNotContainsString('podcast.rss', $logged);
    }

    public function test_logs_a_failed_fetch_without_the_end_of_a_feed_url_with_a_space()
    {
        add_filter('pre_http_request', fn() => [
            'headers' => ['content-type' => 'application/rss+xml'],
            'body' => '<rss><channel>',
            'response' => ['code' => 200, 'message' => ''],
            'cookies' => [],
            'filename' => null,
        ]);
        $id = self::factory()->post->create([
            'post_type' => 'bdt_podcast',
            'meta_input' => ['feed_url' => 'https://feeds.example.com/private/made-up token'],
        ]);

        [, $logged] = $this->capture_error_log(fn() => $this->update_listen($id));

        $this->assertStringContainsString('is invalid XML', $logged);
        $this->assertStringNotContainsString('token', $logged);
    }

    public function test_restores_error_reporting_after_a_fetch()
    {
        $this->fail_feed_fetch();
        $before = error_reporting();
        error_reporting(E_ALL);

        $this->capture_error_log(fn() => $this->post_listen());

        $after = error_reporting($before);
        $this->assertSame(E_ALL, $after);
    }

    public function test_updates_a_listen_whose_feed_cannot_be_fetched()
    {
        $id = self::factory()->post->create([
            'post_type' => 'bdt_podcast',
            'meta_input' => ['feed_url' => self::FEED_URL],
        ]);
        $this->fail_feed_fetch();

        [$response, $logged] = $this->capture_error_log(fn() => $this->update_listen($id));

        $this->assertEquals(200, $response->get_status());
        $this->assertSame('Ep. 72 (edited)', get_post_meta($id, 'podcast_title', true));
        $this->assertStringContainsString("bdt_podcast $id", $logged);
    }

    public function test_records_the_feed_title_and_an_https_image()
    {
        $this->serve_feed_xml(file_get_contents(__DIR__ . '/fixtures/podcast-feed.rss'));

        $id = $this->post_listen()->get_data()['id'];

        $this->assertSame('Not The Top 20', get_post_meta($id, 'feed_title', true));
        $this->assertSame('https://images.example.com/cover.jpg', get_post_meta($id, 'feed_image', true));
    }

    private function named_listen($meta = [], $posted = '2020-02-01 00:00:00')
    {
        return self::factory()->post->create([
            'post_type' => 'bdt_podcast',
            'post_date' => $posted,
            'meta_input' => array_merge([
                'feed_url' => self::FEED_URL,
                'listen_date' => '2020-01-01T00:00:00.000Z',
                'feed_title' => 'The Made-Up Show',
                'feed_image' => 'https://images.example.com/made-up.jpg',
            ], $meta),
        ]);
    }

    private function unnamed_listen($meta = [], $posted = '2020-02-01 00:00:00')
    {
        return $this->named_listen(array_merge(['feed_title' => '', 'feed_image' => ''], $meta), $posted);
    }

    private function id_of_posted_listen()
    {
        [$response] = $this->capture_error_log(fn() => $this->post_listen());

        return $response->get_data()['id'];
    }

    private function assert_feed_details($title, $image, $id)
    {
        $this->assertSame([$title], get_post_meta($id, 'feed_title'));
        $this->assertSame([$image], get_post_meta($id, 'feed_image'));
    }

    public function test_a_fetched_name_and_image_are_used_over_an_earlier_listens()
    {
        $this->named_listen();
        $this->serve_feed_xml(file_get_contents(__DIR__ . '/fixtures/podcast-feed.rss'));

        $this->assert_feed_details('Not The Top 20', 'https://images.example.com/cover.jpg', $this->id_of_posted_listen());
    }

    public function test_a_failed_fetch_takes_the_name_and_image_from_an_named_listen()
    {
        $this->named_listen();
        $this->fail_feed_fetch();

        [$response, $logged] = $this->capture_error_log(fn() => $this->post_listen());

        $id = $response->get_data()['id'];
        $this->assert_feed_details('The Made-Up Show', 'https://images.example.com/made-up.jpg', $id);
        $this->assertStringContainsString("bdt_podcast $id: could not fetch its feed", $logged);
    }

    public function test_a_failed_fetch_uses_the_most_recent_named_listen()
    {
        $this->named_listen(['listen_date' => '2020-01-03T00:00:00.000Z', 'feed_title' => 'Newest Name', 'feed_image' => 'https://images.example.com/newest.jpg']);
        $this->named_listen(['listen_date' => '2020-01-04T00:00:00.000Z', 'feed_title' => '', 'feed_image' => '']);
        $this->named_listen(['listen_date' => '2020-01-02T00:00:00.000Z', 'feed_title' => 'Older Name'], '2020-02-02 00:00:00');
        $this->fail_feed_fetch();

        $this->assert_feed_details('Newest Name', 'https://images.example.com/newest.jpg', $this->id_of_posted_listen());
    }

    public function test_a_failed_fetch_takes_the_image_from_the_most_recent_listen_with_one()
    {
        $this->named_listen(['listen_date' => '2020-01-03T00:00:00.000Z', 'feed_title' => 'Newest Name', 'feed_image' => '']);
        $this->named_listen(['listen_date' => '2020-01-02T00:00:00.000Z', 'feed_title' => 'Older Name']);
        $this->fail_feed_fetch();

        $this->assert_feed_details('Newest Name', 'https://images.example.com/made-up.jpg', $this->id_of_posted_listen());
    }

    public function test_a_failed_fetch_takes_no_image_when_no_listen_is_named()
    {
        $this->unnamed_listen(['feed_image' => 'https://images.example.com/made-up.jpg']);
        $this->fail_feed_fetch();

        $this->assertSame([], get_post_meta($this->id_of_posted_listen(), 'feed_image'));
    }

    public function test_a_failed_fetch_ignores_named_listens_from_other_feeds()
    {
        $this->named_listen(['feed_url' => self::FEED_URL . '2']);
        $this->fail_feed_fetch();

        $id = $this->id_of_posted_listen();

        $this->assertSame([], get_post_meta($id, 'feed_title'));
        $this->assertSame([], get_post_meta($id, 'feed_image'));
    }

    public function test_a_feed_without_a_title_takes_the_name_and_image_from_an_named_listen()
    {
        $this->named_listen();
        $this->serve_feed_xml(self::FEED_WITHOUT_A_TITLE);

        $this->assert_feed_details('The Made-Up Show', 'https://images.example.com/made-up.jpg', $this->id_of_posted_listen());
    }

    public function test_a_feed_without_a_title_keeps_its_own_image_when_no_listen_is_named()
    {
        $this->serve_feed_xml(self::FEED_WITHOUT_A_TITLE);

        $id = $this->id_of_posted_listen();

        $this->assertSame([], get_post_meta($id, 'feed_title'));
        $this->assertSame(['https://images.example.com/untitled.jpg'], get_post_meta($id, 'feed_image'));
    }

    public function test_updating_a_named_listen_leaves_its_details_alone()
    {
        $id = $this->named_listen();
        $this->named_listen(['listen_date' => '2020-01-02T00:00:00.000Z', 'feed_title' => 'Another Name']);
        $this->fail_feed_fetch();

        $this->capture_error_log(fn() => $this->update_listen($id));

        $this->assert_feed_details('The Made-Up Show', 'https://images.example.com/made-up.jpg', $id);
    }

    public function test_filling_in_takes_details_from_a_named_listen_without_fetching()
    {
        $this->named_listen();
        $unnamed = $this->unnamed_listen();
        $this->serve_feed_xml(file_get_contents(__DIR__ . '/fixtures/podcast-feed.rss'));

        $result = bdt_fill_in_feed_details();

        $this->assertSame(['filled' => [$unnamed], 'unfilled' => []], $result);
        $this->assert_feed_details('The Made-Up Show', 'https://images.example.com/made-up.jpg', $unnamed);
    }

    public function test_filling_in_fetches_the_feed_when_no_listen_is_named()
    {
        $unnamed = $this->unnamed_listen();
        $this->serve_feed_xml(file_get_contents(__DIR__ . '/fixtures/podcast-feed.rss'));

        $result = bdt_fill_in_feed_details();

        $this->assertSame(['filled' => [$unnamed], 'unfilled' => []], $result);
        $this->assert_feed_details('Not The Top 20', 'https://images.example.com/cover.jpg', $unnamed);
    }

    public function test_filling_in_covers_listens_with_no_details_stored()
    {
        $this->named_listen();
        $unnamed = self::factory()->post->create([
            'post_type' => 'bdt_podcast',
            'meta_input' => ['feed_url' => self::FEED_URL, 'listen_date' => '2020-01-02T00:00:00.000Z'],
        ]);

        bdt_fill_in_feed_details();

        $this->assert_feed_details('The Made-Up Show', 'https://images.example.com/made-up.jpg', $unnamed);
    }

    public function test_filling_in_reports_the_listens_it_could_not_name()
    {
        $unnamed = $this->unnamed_listen();
        $this->fail_feed_fetch();

        [$result, $logged] = $this->capture_error_log(fn() => bdt_fill_in_feed_details());

        $this->assertSame(['filled' => [], 'unfilled' => [$unnamed]], $result);
        $this->assertStringContainsString("bdt_podcast $unnamed: could not fetch its feed", $logged);
        $this->assertStringNotContainsString('feeds.example.com', $logged);
    }

    public function test_filling_in_covers_more_listens_than_fit_on_a_page()
    {
        update_option('posts_per_page', 1);
        $this->named_listen();
        $newer = $this->unnamed_listen(['listen_date' => '2020-01-03T00:00:00.000Z']);
        $older = $this->unnamed_listen(['listen_date' => '2020-01-02T00:00:00.000Z']);

        $this->assertSame(['filled' => [$newer, $older], 'unfilled' => []], bdt_fill_in_feed_details());
    }

    public function test_filling_in_can_be_limited_to_the_most_recent_listens()
    {
        $this->named_listen();
        $newer = $this->unnamed_listen(['listen_date' => '2020-01-03T00:00:00.000Z']);
        $older = $this->unnamed_listen(['listen_date' => '2020-01-02T00:00:00.000Z'], '2020-02-02 00:00:00');

        $this->assertSame(['filled' => [$newer], 'unfilled' => []], bdt_fill_in_feed_details(1));
        $this->assert_feed_details('', '', $older);
    }

    public function test_filling_in_twice_changes_nothing_the_second_time()
    {
        $this->named_listen();
        $unnamed = $this->unnamed_listen();
        bdt_fill_in_feed_details();
        $this->named_listen(['listen_date' => '2020-01-05T00:00:00.000Z', 'feed_title' => 'Another Name']);

        $this->assertSame(['filled' => [], 'unfilled' => []], bdt_fill_in_feed_details());
        $this->assert_feed_details('The Made-Up Show', 'https://images.example.com/made-up.jpg', $unnamed);
    }
}
