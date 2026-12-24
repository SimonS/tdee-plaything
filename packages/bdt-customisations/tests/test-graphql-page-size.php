<?php

class GraphQLPageSizeTest extends \WP_UnitTestCase
{
    public function set_up()
    {
        parent::set_up();
        \WPGraphQL::clear_schema();
    }

    private function count_returned($connection, $first)
    {
        $result = graphql(['query' => "{ $connection(first: $first) { nodes { databaseId } } }"]);

        $this->assertArrayNotHasKey('errors', $result);

        return count($result['data'][$connection]['nodes']);
    }

    public function test_podcasts_returns_up_to_500_a_page()
    {
        self::factory()->post->create_many(501, ['post_type' => 'bdt_podcast']);

        $this->assertSame(500, $this->count_returned('podcasts', 1000));
    }

    public function test_other_connections_return_up_to_100_a_page()
    {
        self::factory()->post->create_many(101, ['post_type' => 'post']);

        $this->assertSame(100, $this->count_returned('posts', 500));
    }
}
