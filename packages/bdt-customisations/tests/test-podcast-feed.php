<?php
namespace bdt;

class Test_Podcast_Feed extends \WP_UnitTestCase
{
    const FEED_URL = 'https://feeds.example.com/podcast.rss';

    /**
     * @var \WP_REST_Server
     */
    private $server;

    public function setUp(): void
    {
        parent::setUp();

        bdt_register_podcast_listen();

        global $wp_rest_server;
        $this->server = $wp_rest_server = new \WP_REST_Server;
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

    private function capture_error_log(callable $action)
    {
        $log = tempnam(sys_get_temp_dir(), 'php-error-log');
        $previous_log = ini_set('error_log', $log);
        try {
            $result = $action();
        } finally {
            ini_set('error_log', $previous_log);
        }
        $logged = file_get_contents($log);
        unlink($log);

        return [$result, $logged];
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
        $this->assertStringContainsString(self::FEED_URL, $logged);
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
