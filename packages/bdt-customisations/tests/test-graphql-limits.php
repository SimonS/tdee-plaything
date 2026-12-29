<?php

class GraphQLLimitsTest extends \WP_UnitTestCase
{
    use \bdt\UsesFreshGraphQLSchema;

    private function post_over_http($body)
    {
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_SERVER['CONTENT_TYPE'] = 'application/x-www-form-urlencoded';
        $_POST = $body;
        add_filter('graphql_is_valid_http_content_type', '__return_true');

        try {
            return (new \WPGraphQL\Request())->execute_http();
        } finally {
            unset($_SERVER['CONTENT_TYPE']);
            $_SERVER['REQUEST_METHOD'] = 'GET';
            $_POST = [];
        }
    }

    public function test_a_single_query_over_http_runs()
    {
        self::factory()->post->create(['post_title' => 'Toast']);

        $response = $this->post_over_http(['query' => '{ posts { nodes { title } } }']);

        $this->assertSame([['title' => 'Toast']], $response->toArray()['data']['posts']['nodes']);
    }

    public function test_a_batch_of_queries_is_rejected_before_any_post_is_fetched()
    {
        $fetches = did_action('pre_get_posts');
        $query = ['query' => '{ posts { nodes { title } } }'];

        try {
            $this->post_over_http([$query, $query]);
            $this->fail('The batch ran');
        } catch (\GraphQL\Error\Error $error) {
            $this->assertSame('Batch Queries are not supported', $error->getMessage());
        }

        $this->assertSame($fetches, did_action('pre_get_posts'));
    }

    private function run_query($query, $variables = [])
    {
        return graphql(['query' => $query, 'variables' => $variables]);
    }

    private function assert_rejected_by_the_limit($result)
    {
        $this->assertArrayNotHasKey('data', $result);
        $this->assertStringContainsString('1000', $result['errors'][0]['message']);
    }

    private function pages($count, $field)
    {
        $aliases = array_map(fn($number) => "page$number: $field", range(1, $count));

        return implode(' ', $aliases);
    }

    public function queries_at_and_over_the_limit()
    {
        $ids = '{ nodes { id } }';
        $with_tags = '{ nodes { id tags { nodes { name } } } }';
        $page = 'fragment Page on RootQueryToPodcastConnection { nodes { id } }';
        $tagged = 'fragment Tagged on Post { tags(first: 9) { nodes { name } } }';

        return [
            'one page' => [
                "{ podcasts(first: 1000) $ids }",
                "{ podcasts(first: 1001) $ids }",
            ],
            'aliased pages' => [
                '{ ' . $this->pages(10, "podcasts(first: 100) $ids") . ' }',
                '{ ' . $this->pages(10, "podcasts(first: 100) $ids") . " extra: podcasts(first: 1) $ids }",
            ],
            'last' => [
                "{ podcasts(last: 1000) $ids }",
                "{ podcasts(last: 1001) $ids }",
            ],
            'connections without first or last' => [
                '{ ' . $this->pages(100, "podcasts $ids") . ' }',
                '{ ' . $this->pages(100, "podcasts $ids") . " extra: podcasts(first: 1) $ids }",
            ],
            'first of 0, which WPGraphQL reads as its default' => [
                "{ podcasts(first: 990) $ids extra: podcasts(first: 0) $ids }",
                "{ podcasts(first: 991) $ids extra: podcasts(first: 0) $ids }",
            ],
            'a connection inside each node' => [
                "{ posts(first: 90) $with_tags podcasts(first: 10) $ids }",
                "{ posts(first: 90) $with_tags podcasts(first: 11) $ids }",
            ],
            'a connection inside each edge' => [
                "{ posts(first: 90) { edges { node { tags { nodes { name } } } } } podcasts(first: 10) $ids }",
                "{ posts(first: 90) { edges { node { tags { nodes { name } } } } } podcasts(first: 11) $ids }",
            ],
            'a connection that holds one node' => [
                '{ posts(first: 500) { nodes { author { node { name } } } } }',
                "{ posts(first: 500) { nodes { author { node { name } } } } podcasts(first: 1) $ids }",
            ],
            'a connection inside one that holds one node' => [
                "{ posts(first: 100) { nodes { author { node { posts(first: 8) $ids } } } } }",
                "{ posts(first: 100) { nodes { author { node { posts(first: 8) $ids } } } } podcasts(first: 1) $ids }",
            ],
            'nodes looked up one at a time' => [
                '{ ' . $this->pages(10, 'nodeByUri(uri: "/") { id }') . " podcasts(first: 990) $ids }",
                '{ ' . $this->pages(10, 'nodeByUri(uri: "/") { id }') . " podcasts(first: 991) $ids }",
            ],
            'a connection inside a node looked up on its own' => [
                "{ nodeByUri(uri: \"/\") { ... on User { posts(first: 999) $ids } } }",
                "{ nodeByUri(uri: \"/\") { ... on User { posts(first: 1000) $ids } } }",
            ],
            'fragments' => [
                "{ one: podcasts(first: 500) { ...Page } two: podcasts(first: 500) { ...Page } } $page",
                "{ one: podcasts(first: 500) { ...Page } two: podcasts(first: 501) { ...Page } } $page",
            ],
            'a connection inside a fragment on an interface' => [
                "{ contentNodes(first: 100) { nodes { id ...Tagged } } } $tagged",
                "{ contentNodes(first: 100) { nodes { id ...Tagged } } podcasts(first: 1) $ids } $tagged",
            ],
            'type names, which are not nodes' => [
                '{ __typename podcasts(first: 1000) { __typename nodes { __typename } } }',
                '{ __typename podcasts(first: 1001) { __typename nodes { __typename } } }',
            ],
        ];
    }

    /**
     * @dataProvider queries_at_and_over_the_limit
     */
    public function test_a_query_runs_up_to_1000_nodes($at_limit, $over_limit)
    {
        $result = $this->run_query($at_limit);
        $this->assertArrayNotHasKey('errors', $result);
        $this->assertArrayHasKey('data', $result);

        $fetches = did_action('pre_get_posts');
        $this->assert_rejected_by_the_limit($this->run_query($over_limit));
        $this->assertSame($fetches, did_action('pre_get_posts'));
    }

    /**
     * @testWith ["first"]
     *           ["last"]
     */
    public function test_a_page_size_given_as_a_variable_counts($argument)
    {
        $query = "query (\$size: Int) { podcasts($argument: \$size) { nodes { id } } }";

        $this->assertArrayNotHasKey('errors', $this->run_query($query, ['size' => 1000]));
        $this->assert_rejected_by_the_limit($this->run_query($query, ['size' => 1001]));
    }

    public function test_a_negative_page_size_does_not_make_room_for_more_nodes()
    {
        $result = $this->run_query(
            '{ podcasts(first: 1001) { nodes { id } } less: podcasts(first: -500) { nodes { id } } }'
        );

        $this->assert_rejected_by_the_limit($result);
    }

    public function test_the_limit_applies_over_http()
    {
        $response = $this->post_over_http(['query' => '{ podcasts(first: 1001) { nodes { id } } }']);

        $this->assert_rejected_by_the_limit($response->toArray());
    }

    public function test_a_query_within_the_limit_is_still_validated()
    {
        $result = $this->run_query('{ podcasts { nodes { id shoeSize } } }');

        $this->assertStringContainsString('Cannot query field "shoeSize"', $result['errors'][0]['message']);
    }
}
