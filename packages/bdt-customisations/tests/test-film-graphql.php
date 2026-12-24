<?php

class FilmGraphQLTest extends \WP_UnitTestCase
{
    public function set_up()
    {
        parent::set_up();
        \WPGraphQL::clear_schema();
    }

    public function test_an_unrated_film_has_a_null_rating()
    {
        $id = self::factory()->post->create(['post_type' => 'bdt_film']);
        $result = graphql(['query' => "{ film(id: $id, idType: DATABASE_ID) { rating } }"]);

        $this->assertArrayNotHasKey('errors', $result);
        $this->assertSame(['rating' => null], $result['data']['film']);
    }
}
