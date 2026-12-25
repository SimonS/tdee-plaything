<?php

namespace bdt;

class Test_Podcast_Feed extends \WP_UnitTestCase
{
    use CapturesErrorLog;

    private const FEED_URL = 'https://feeds.example.com/podcast.rss';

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
        $this->serve_feed([
            'headers' => ['content-type' => 'application/rss+xml'],
            'body' => file_get_contents(__DIR__ . '/fixtures/podcast-feed.rss'),
            'response' => ['code' => 200, 'message' => 'OK'],
            'cookies' => [],
            'filename' => null,
        ]);

        $id = $this->post_listen()->get_data()['id'];

        $this->assertSame('Not The Top 20', get_post_meta($id, 'feed_title', true));
        $this->assertSame('https://images.example.com/cover.jpg', get_post_meta($id, 'feed_image', true));
    }
}
