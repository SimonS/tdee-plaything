<?php

class FilmGraphQLTest extends \WP_UnitTestCase
{
    use \bdt\UsesFreshGraphQLSchema;

    private const META = 'meta { image runtime original_language }';

    private function query_film($meta, $fields)
    {
        $id = self::factory()->post->create(['post_type' => 'bdt_film', 'meta_input' => $meta]);
        $result = graphql(['query' => "{ film(id: $id, idType: DATABASE_ID) { $fields } }"]);

        $this->assertArrayNotHasKey('errors', $result);
        return $result['data']['film'];
    }

    private function fail_on_any_http_call()
    {
        add_filter('pre_http_request', fn($response, $args, $url) => $this->fail("Called $url"), 10, 3);
    }

    public function test_an_unrated_film_has_a_null_rating()
    {
        $this->assertSame(['rating' => null], $this->query_film([], 'rating'));
    }

    public function test_a_films_meta_is_its_stored_details()
    {
        $this->fail_on_any_http_call();

        $film = $this->query_film([
            'film_title' => 'Jaws',
            'year' => 1975,
            'poster' => 'https://image.tmdb.org/t/p/w154/stored.jpg',
            'runtime' => 124,
            'original_language' => 'en',
        ], self::META);

        $this->assertSame([
            'image' => 'https://image.tmdb.org/t/p/w154/stored.jpg',
            'runtime' => 124,
            'original_language' => 'en',
        ], $film['meta']);
    }

    public function test_a_film_without_details_has_empty_meta()
    {
        $this->fail_on_any_http_call();

        $film = $this->query_film(['film_title' => 'Jaws', 'year' => 1975], self::META);

        $this->assertSame(['image' => null, 'runtime' => null, 'original_language' => null], $film['meta']);
    }
}
