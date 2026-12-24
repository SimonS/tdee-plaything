<?php

class PodcastGraphQLTest extends \WP_UnitTestCase
{
    public function set_up()
    {
        parent::set_up();
        \WPGraphQL::clear_schema();
    }

    public function stored_and_returned()
    {
        return [
            'an ampersand' => ['Fun &amp; Practical', 'Fun & Practical'],
            'a zero-padded numeric entity' => ['James O&#039;Brien', "James O'Brien"],
            'a numeric entity outside ASCII' => ['World&#8217;s Greatest Con', 'World’s Greatest Con'],
            'named quotes' => ['&quot;Lenny&apos;s&quot;', '"Lenny\'s"'],
            'no entities' => ['Café & Crumbs', 'Café & Crumbs'],
            'an empty value' => ['', ''],
        ];
    }

    private function query_field($field, $meta_key, $stored)
    {
        $id = self::factory()->post->create(['post_type' => 'bdt_podcast', 'meta_input' => [$meta_key => $stored]]);
        $result = graphql(['query' => "{ podcast(id: $id, idType: DATABASE_ID) { $field } }"]);

        $this->assertArrayNotHasKey('errors', $result);
        $this->assertSame($stored, get_post_meta($id, $meta_key, true));

        return $result['data']['podcast'][$field];
    }

    /**
     * @dataProvider stored_and_returned
     */
    public function test_feed_title_is_decoded($stored, $returned)
    {
        $this->assertSame($returned, $this->query_field('feedTitle', 'feed_title', $stored));
    }

    public function test_feed_image_is_decoded()
    {
        $this->assertSame(
            'https://example.com/art.jpg?ixlib=rails-2.1.2&max-w=3000&title=O\'Brien',
            $this->query_field('feedImage', 'feed_image', 'https://example.com/art.jpg?ixlib=rails-2.1.2&amp;max-w=3000&amp;title=O&#039;Brien')
        );
    }

    /**
     * @dataProvider images_without_entities
     */
    public function test_feed_image_without_entities_is_unchanged($stored)
    {
        $this->assertSame($stored, $this->query_field('feedImage', 'feed_image', $stored));
    }

    public function images_without_entities()
    {
        return [
            'a query string' => ['https://example.com/art.jpg?w=1&copy=2&region=gb'],
            'an empty value' => [''],
        ];
    }
}
