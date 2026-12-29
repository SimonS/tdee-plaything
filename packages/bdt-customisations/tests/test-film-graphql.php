<?php

class FilmGraphQLTest extends \WP_UnitTestCase
{
    use \bdt\UsesFreshGraphQLSchema;

    public function test_an_unrated_film_has_a_null_rating()
    {
        $id = self::factory()->post->create(['post_type' => 'bdt_film']);
        $result = graphql(['query' => "{ film(id: $id, idType: DATABASE_ID) { rating } }"]);

        $this->assertArrayNotHasKey('errors', $result);
        $this->assertSame(['rating' => null], $result['data']['film']);
    }

    private function query_meta($id)
    {
        add_filter('pre_http_request', fn($response, $args, $url) => $this->fail("Called $url"), 10, 3);
        $result = graphql(['query' => "{ film(id: $id, idType: DATABASE_ID) { meta { image runtime original_language } } }"]);

        $this->assertArrayNotHasKey('errors', $result);
        return $result['data']['film']['meta'];
    }

    public function test_a_films_meta_is_its_stored_details()
    {
        $id = self::factory()->post->create(['post_type' => 'bdt_film', 'meta_input' => [
            'film_title' => 'Jaws',
            'year' => 1975,
            'poster' => 'https://image.tmdb.org/t/p/w154/stored.jpg',
            'runtime' => 124,
            'original_language' => 'en',
        ]]);

        $this->assertSame([
            'image' => 'https://image.tmdb.org/t/p/w154/stored.jpg',
            'runtime' => 124,
            'original_language' => 'en',
        ], $this->query_meta($id));
    }

    public function test_a_film_without_details_has_empty_meta()
    {
        $id = self::factory()->post->create(['post_type' => 'bdt_film', 'meta_input' => ['film_title' => 'Jaws', 'year' => 1975]]);

        $this->assertSame(['image' => null, 'runtime' => null, 'original_language' => null], $this->query_meta($id));
    }
}
