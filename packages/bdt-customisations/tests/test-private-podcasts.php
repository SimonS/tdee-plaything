<?php

namespace bdt;

class Test_Private_Podcasts extends \WP_UnitTestCase
{
    use UsesFreshGraphQLSchema;

    private const LISTEN = [
        'podcast_title' => 'Ep. 72',
        'overcast_url' => 'https://overcast.example.com/+abc',
        'source_url' => 'https://cdn.example.com/episode-72.mp3?token=made-up-token',
        'url' => 'https://example.com/episodes/72',
        'feed_url' => 'https://feeds.example.com/show',
        'feed_title' => 'Some Show',
    ];
    private const URL_FIELDS = [
        'overcastURL' => 'overcast_url',
        'sourceURL' => 'source_url',
        'episodeURL' => 'url',
        'feedURL' => 'feed_url',
    ];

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
    }

    private function create_listen($meta = [])
    {
        return self::factory()->post->create([
            'post_type' => 'bdt_podcast',
            'meta_input' => array_merge(self::LISTEN, $meta),
        ]);
    }

    private function graphql_listen($id)
    {
        $fields = 'isPrivate feedTitle ' . implode(' ', array_keys(self::URL_FIELDS));
        $result = graphql(['query' => "{ podcast(id: $id, idType: DATABASE_ID) { $fields } }"]);

        $this->assertArrayNotHasKey('errors', $result);

        return $result['data']['podcast'];
    }

    private function rest_listen($id, $params = [])
    {
        $request = new \WP_REST_Request('GET', "/wp/v2/bdt_podcast_listen/$id");
        $request->set_query_params($params);
        $response = rest_do_request($request);

        return apply_filters('rest_post_dispatch', $response, $this->server, $request)->get_data();
    }

    private function sign_in_as($role)
    {
        wp_set_current_user(self::factory()->user->create(['role' => $role]));
    }

    private function assert_private($id)
    {
        $this->assertTrue($this->graphql_listen($id)['isPrivate']);
        $this->assertTrue($this->rest_listen($id)['is_private']);
    }

    private function assert_not_private($id)
    {
        $this->assertFalse($this->graphql_listen($id)['isPrivate']);
        $this->assertFalse($this->rest_listen($id)['is_private']);
    }

    public function private_listens()
    {
        return [
            'a feed under /private/' => [['feed_url' => 'https://feeds.example.com/show/private/made-up-token']],
            'a feed with a query string' => [['feed_url' => 'https://feeds.example.com/show?auth=made-up-token']],
            'a title naming its subscriber' => [['feed_title' => 'Some Show (private feed for reader@example.com)']],
        ];
    }

    /**
     * @dataProvider private_listens
     */
    public function test_recognises_a_private_feed($meta)
    {
        $this->assert_private($this->create_listen($meta));
    }

    public function ordinary_listens()
    {
        return [
            'an ordinary feed' => [[]],
            'a feed with private elsewhere in its URL' => [['feed_url' => 'https://private/private-lives/feed']],
            'a title with private in it' => [['feed_title' => 'Private Lives (a private feed)']],
            'no feed' => [['feed_url' => '', 'feed_title' => '']],
        ];
    }

    /**
     * @dataProvider ordinary_listens
     */
    public function test_leaves_an_ordinary_listen_unchanged($meta)
    {
        update_option('bdt_private_podcast_feeds', "https://feeds.example.com/another\n\n");
        $stored = array_merge(self::LISTEN, $meta);
        $id = $this->create_listen($meta);

        $this->assert_not_private($id);
        $graphql = $this->graphql_listen($id);
        $this->assertSame($stored['feed_title'], $graphql['feedTitle']);
        foreach (self::URL_FIELDS as $field => $key) {
            $this->assertSame($stored[$key], $graphql[$field]);
        }
        $this->assertEquals($stored, array_intersect_key($this->rest_listen($id)['meta'], $stored));
    }

    public function listed_feeds()
    {
        return [
            'the same URL' => ['https://feeds.example.com/show'],
            'among other feeds' => ["https://feeds.example.com/one\r\nhttps://feeds.example.com/show\r\nhttps://feeds.example.com/two"],
            'with spaces around it' => ["  https://feeds.example.com/show\t"],
            'with http' => ['http://feeds.example.com/show'],
            'with a trailing slash' => ['https://feeds.example.com/show/'],
        ];
    }

    /**
     * @dataProvider listed_feeds
     */
    public function test_a_listens_feed_is_private_while_it_is_listed($list)
    {
        $id = $this->create_listen();
        $this->assert_not_private($id);

        update_option('bdt_private_podcast_feeds', $list);
        $this->assert_private($id);

        update_option('bdt_private_podcast_feeds', '');
        $this->assert_not_private($id);
    }

    public function test_a_stored_feed_url_matches_the_list_with_http_and_a_trailing_slash()
    {
        update_option('bdt_private_podcast_feeds', 'https://feeds.example.com/show');

        $this->assert_private($this->create_listen(['feed_url' => ' HTTP://feeds.example.com/show/ ']));
    }

    private function create_private_listen()
    {
        return $this->create_listen([
            'feed_url' => 'https://feeds.example.com/show/private/made-up-token',
            'feed_title' => 'Some Show &amp; Tell (private feed for reader@example.com)',
        ]);
    }

    /**
     * @dataProvider readers
     */
    public function test_hides_a_private_listens_links_and_subscriber_from_a_reader($role)
    {
        $id = $this->create_private_listen();
        $this->sign_in_as($role);

        $graphql = $this->graphql_listen($id);
        $rest = $this->rest_listen($id);

        $this->assertSame('Some Show & Tell', $graphql['feedTitle']);
        $this->assertSame('Some Show &amp; Tell', $rest['meta']['feed_title']);
        $this->assertSame('Ep. 72', $rest['meta']['podcast_title']);
        foreach (self::URL_FIELDS as $field => $key) {
            $this->assertNull($graphql[$field]);
            $this->assertSame('', $rest['meta'][$key]);
        }
        foreach ([$graphql, $rest] as $response) {
            $this->assertStringNotContainsString('made-up-token', wp_json_encode($response));
            $this->assertStringNotContainsString('reader@example.com', wp_json_encode($response));
        }
    }

    public function readers()
    {
        return ['logged out' => [''], 'a subscriber' => ['subscriber']];
    }

    public function test_hides_a_private_listens_links_in_a_list()
    {
        $this->create_private_listen();

        $list = rest_do_request(new \WP_REST_Request('GET', '/wp/v2/bdt_podcast_listen'))->get_data();

        $this->assertCount(1, $list);
        $this->assertSame('', $list[0]['meta']['feed_url']);
    }

    public function test_hides_a_subscriber_named_on_a_titles_second_line()
    {
        $id = $this->create_listen(['feed_title' => "Some Show (private feed for\nreader@example.com)"]);

        $this->assertSame('Some Show', $this->graphql_listen($id)['feedTitle']);
    }

    public function test_an_embedded_private_listen_has_no_meta()
    {
        $this->assertArrayNotHasKey('meta', $this->rest_listen($this->create_private_listen(), ['context' => 'embed']));
    }

    public function test_a_user_who_can_edit_a_private_listen_gets_the_stored_values_from_rest()
    {
        $id = $this->create_private_listen();
        $this->sign_in_as('editor');

        $rest = $this->rest_listen($id);

        $this->assertTrue($rest['is_private']);
        foreach (array_keys(self::LISTEN) as $key) {
            $this->assertSame(get_post_meta($id, $key, true), $rest['meta'][$key]);
        }
    }

    public function test_graphql_hides_a_private_listens_links_from_a_user_who_can_edit_it()
    {
        $id = $this->create_private_listen();
        $this->sign_in_as('administrator');

        $this->assertSame([
            'isPrivate' => true,
            'feedTitle' => 'Some Show & Tell',
            'overcastURL' => null,
            'sourceURL' => null,
            'episodeURL' => null,
            'feedURL' => null,
        ], $this->graphql_listen($id));
    }

    public function test_a_reader_can_ask_for_is_private_alone()
    {
        $this->assertSame(
            ['is_private' => true],
            $this->rest_listen($this->create_private_listen(), ['_fields' => 'is_private'])
        );
    }

    public function test_is_private_cannot_be_set()
    {
        $id = $this->create_listen();
        remove_action('rest_after_insert_bdt_podcast', 'new_podcast');
        $this->sign_in_as('administrator');
        $request = new \WP_REST_Request('POST', "/wp/v2/bdt_podcast_listen/$id");
        $request->set_body_params(['is_private' => true]);

        $this->assertFalse(rest_do_request($request)->get_data()['is_private']);

        $schema = rest_do_request(new \WP_REST_Request('OPTIONS', '/wp/v2/bdt_podcast_listen'))->get_data()['schema'];
        $this->assertTrue($schema['properties']['is_private']['readonly']);
    }

    private function render_settings()
    {
        global $wp_settings_fields;
        $wp_settings_fields = [];
        bdt_register_private_podcast_feeds_setting();

        ob_start();
        do_settings_fields('reading', 'default');

        return ob_get_clean();
    }

    public function test_the_reading_settings_show_the_list()
    {
        update_option('bdt_private_podcast_feeds', "https://feeds.example.com/one\n</textarea>");

        $html = $this->render_settings();

        $this->assertNotFalse(has_action('admin_init', 'bdt_register_private_podcast_feeds_setting'));

        $this->assertStringContainsString('Private podcast feeds', $html);
        $this->assertStringContainsString('name="bdt_private_podcast_feeds"', $html);
        $this->assertStringContainsString("https://feeds.example.com/one\n&lt;/textarea&gt;</textarea>", $html);
        $this->assertStringContainsString('next build', $html);
    }

    public function roles()
    {
        return [
            'an administrator' => ['administrator', true],
            'an editor' => ['editor', false],
            'an author' => ['author', false],
            'a subscriber' => ['subscriber', false],
            'logged out' => ['', false],
        ];
    }

    /**
     * @dataProvider roles
     */
    public function test_only_an_administrator_has_the_reading_settings_capability($role, $allowed)
    {
        $this->render_settings();
        $this->sign_in_as($role);

        $capability = apply_filters('option_page_capability_reading', 'manage_options');

        $this->assertSame($allowed, current_user_can($capability));
    }

    public function test_the_list_is_saved_with_the_reading_settings_and_kept_out_of_the_apis()
    {
        update_option('bdt_private_podcast_feeds', 'https://feeds.example.com/listed');
        $this->render_settings();
        $this->sign_in_as('administrator');

        $this->assertContains('bdt_private_podcast_feeds', apply_filters('allowed_options', [])['reading']);
        $settings = rest_do_request(new \WP_REST_Request('GET', '/wp/v2/settings'));
        $this->assertEquals(200, $settings->get_status());
        $this->assertStringNotContainsString('feeds.example.com', wp_json_encode($settings->get_data()));
        $graphql = graphql(['query' => '{ __type(name: "Settings") { fields { name } } }']);
        $this->assertStringNotContainsStringIgnoringCase('podcast', wp_json_encode($graphql['data']));
    }
}
