<?php

namespace bdt;

class Test_Podcast_Duplicates extends \WP_UnitTestCase
{
    private const SOURCE_URL = 'https://example.com/episode-72.mp3';
    private const OTHER_SOURCE_URL = 'https://example.com/episode-73.mp3';

    /**
     * @var \WP_REST_Server
     */
    private $server;

    public function setUp(): void
    {
        parent::setUp();

        bdt_register_podcast_listen();
        remove_action('rest_after_insert_bdt_podcast', 'new_podcast');

        global $wp_rest_server;
        $this->server = $wp_rest_server = new \WP_REST_Server();
        do_action('rest_api_init');

        wp_set_current_user(self::factory()->user->create(['role' => 'administrator']));
    }

    private function post_listen($source_url, $route = '/wp/v2/bdt_podcast_listen', $feed_url = '')
    {
        $request = new \WP_REST_Request('POST', $route);
        $request->set_header('content-type', 'application/json');
        $request->set_body(wp_json_encode([
            'status' => 'publish',
            'meta' => array_merge(
                ['podcast_title' => 'Ep. 72', 'source_url' => $source_url],
                $feed_url === '' ? [] : ['feed_url' => $feed_url]
            ),
        ]));

        return $this->server->dispatch($request);
    }

    private function listens_with_source_url($source_url)
    {
        return (new \WP_Query([
            'post_type' => 'bdt_podcast',
            'post_status' => 'any',
            'meta_key' => 'source_url',
            'meta_value' => $source_url,
            'fields' => 'ids',
        ]))->posts;
    }

    public function test_rejects_a_second_listen_with_the_same_source_url()
    {
        $this->assertEquals(201, $this->post_listen(self::SOURCE_URL)->get_status());

        $second = $this->post_listen(self::SOURCE_URL);

        $this->assertEquals(409, $second->get_status());
        $this->assertEquals('duplicate_podcast', $second->get_data()['code']);
        $this->assertCount(1, $this->listens_with_source_url(self::SOURCE_URL));
    }

    public function test_accepts_a_listen_with_a_different_source_url()
    {
        $this->post_listen(self::SOURCE_URL);

        $this->assertEquals(201, $this->post_listen(self::OTHER_SOURCE_URL)->get_status());
        $this->assertCount(1, $this->listens_with_source_url(self::OTHER_SOURCE_URL));
    }

    public function test_accepts_listens_without_a_source_url()
    {
        $this->assertEquals(201, $this->post_listen('')->get_status());
        $this->assertEquals(201, $this->post_listen('')->get_status());
    }

    public function test_updating_an_existing_listen_is_not_rejected()
    {
        $id = $this->post_listen(self::SOURCE_URL)->get_data()['id'];

        $update = $this->post_listen(self::SOURCE_URL, "/wp/v2/bdt_podcast_listen/$id");

        $this->assertEquals(200, $update->get_status());
        $this->assertCount(1, $this->listens_with_source_url(self::SOURCE_URL));
    }

    private function post_private_listen($source_url, $token)
    {
        return $this->post_listen(
            "$source_url?token=$token",
            '/wp/v2/bdt_podcast_listen',
            "https://feeds.example.com/show/private/$token"
        );
    }

    public function test_rejects_a_second_private_listen_whose_token_differs()
    {
        $this->assertEquals(201, $this->post_private_listen(self::SOURCE_URL, 'made-up-token')->get_status());

        $second = $this->post_private_listen(self::SOURCE_URL, 'another-token');

        $this->assertEquals(409, $second->get_status());
        $this->assertEquals('duplicate_podcast', $second->get_data()['code']);
    }

    public function test_rejects_a_private_listen_already_stored_without_a_token()
    {
        $this->post_listen(self::SOURCE_URL);

        $this->assertEquals(409, $this->post_private_listen(self::SOURCE_URL, 'made-up-token')->get_status());
    }

    public function test_rejects_a_listen_stored_with_a_title_naming_its_subscriber()
    {
        $id = $this->post_listen(self::SOURCE_URL . '?token=made-up-token')->get_data()['id'];
        update_post_meta($id, 'feed_title', 'Some Show (private feed for reader@example.com)');

        $this->assertEquals(409, $this->post_listen(self::SOURCE_URL . '?token=another-token')->get_status());
    }

    public function test_accepts_a_different_private_listen()
    {
        $this->post_private_listen(self::SOURCE_URL, 'made-up-token');
        $this->post_private_listen('https://example.com/episode-7.mp3.mp3', 'made-up-token');

        $this->assertEquals(201, $this->post_private_listen(self::OTHER_SOURCE_URL, 'made-up-token')->get_status());
        $this->assertEquals(201, $this->post_private_listen('https://example.com/episode-7.mp3', 'made-up-token')->get_status());
    }

    public function test_finds_a_private_listen_among_many_that_share_its_start()
    {
        $id = $this->post_private_listen(self::SOURCE_URL, 'made-up-token')->get_data()['id'];
        wp_update_post(['ID' => $id, 'post_date' => '2020-01-01 00:00:00']);
        foreach (range(1, 11) as $i) {
            $this->post_private_listen(self::SOURCE_URL . "/$i", 'made-up-token');
        }

        $this->assertEquals(409, $this->post_private_listen(self::SOURCE_URL, 'another-token')->get_status());
    }

    public function test_accepts_ordinary_listens_whose_query_strings_differ()
    {
        $this->assertEquals(201, $this->post_listen(self::SOURCE_URL . '?id=1')->get_status());
        $this->assertEquals(201, $this->post_listen(self::SOURCE_URL . '?id=2')->get_status());
    }
}
