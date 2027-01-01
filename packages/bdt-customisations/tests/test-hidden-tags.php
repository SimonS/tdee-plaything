<?php

class HiddenTagsTest extends \WP_UnitTestCase
{
    use \bdt\SignsIn;
    use \bdt\UsesFreshGraphQLSchema;

    private const ALL = ['On a draft', 'On a private post', 'On a private post and a published one', 'Unused'];
    private const PUBLISHED = ['On a private post and a published one'];

    private $tags = [];

    public function setUp(): void
    {
        parent::setUp();

        foreach (self::ALL as $name) {
            $this->tags[$name] = self::factory()->tag->create(['name' => $name]);
        }
        $this->create_post('private', ['On a private post', 'On a private post and a published one']);
        $this->create_post('draft', ['On a draft']);
        $this->create_post('publish', ['On a private post and a published one']);
    }

    private function create_post($status, $tags)
    {
        $id = self::factory()->post->create(['post_status' => $status]);
        wp_set_post_tags($id, $tags);

        return $id;
    }

    private function rest($route, $params = [])
    {
        $request = new \WP_REST_Request('GET', $route);
        $request->set_query_params($params);

        return rest_do_request($request);
    }

    private function names($items, $key = 'name')
    {
        $names = wp_list_pluck($items, $key);
        sort($names);

        return $names;
    }

    public function readers()
    {
        return [
            'signed out' => [null, self::PUBLISHED],
            'a subscriber' => ['subscriber', self::PUBLISHED],
            'a contributor' => ['contributor', self::ALL],
        ];
    }

    /**
     * @dataProvider readers
     */
    public function test_rest_lists_the_tags_a_reader_can_see($role, $visible)
    {
        $this->sign_in_as($role);

        $response = $this->rest('/wp/v2/tags');

        $this->assertSame($visible, $this->names($response->get_data()));
        $this->assertSame(count($visible), $response->get_headers()['X-WP-Total']);
    }

    /**
     * @dataProvider readers
     */
    public function test_rest_lists_tags_asked_for_by_id_only_if_a_reader_can_see_them($role, $visible)
    {
        $this->sign_in_as($role);

        $response = $this->rest('/wp/v2/tags', ['include' => array_values($this->tags)]);

        $this->assertSame($visible, $this->names($response->get_data()));
    }

    /**
     * @dataProvider readers
     */
    public function test_rest_returns_one_tag_only_if_a_reader_can_see_it($role, $visible)
    {
        $this->sign_in_as($role);

        foreach ($this->tags as $name => $id) {
            $response = $this->rest("/wp/v2/tags/$id");
            $this->assertSame(in_array($name, $visible, true) ? 200 : 404, $response->get_status(), $name);
        }
    }

    /**
     * @dataProvider readers
     */
    public function test_rest_search_finds_the_tags_a_reader_can_see($role, $visible)
    {
        $this->sign_in_as($role);

        $response = $this->rest('/wp/v2/search', ['type' => 'term', 'subtype' => 'post_tag']);

        $this->assertSame($visible, $this->names($response->get_data(), 'title'));
    }

    public function test_a_tag_appears_once_a_post_with_it_is_published()
    {
        $this->create_post('publish', ['On a draft']);

        $names = $this->names($this->rest('/wp/v2/tags')->get_data());

        $this->assertSame(['On a draft', 'On a private post and a published one'], $names);
    }

    public function test_an_unused_category_is_still_shown()
    {
        $id = self::factory()->category->create(['name' => 'Unused category']);

        $this->assertContains('Unused category', $this->names($this->rest('/wp/v2/categories')->get_data()));
        $search = $this->rest('/wp/v2/search', ['type' => 'term', 'subtype' => 'category']);
        $this->assertContains('Unused category', $this->names($search->get_data(), 'title'));
        $graphql = graphql(['query' => "{ category(id: $id, idType: DATABASE_ID) { name } }"]);
        $this->assertSame(['name' => 'Unused category'], $graphql['data']['category']);
    }

    /**
     * @dataProvider readers
     */
    public function test_graphql_lists_the_tags_a_reader_can_see($role, $visible)
    {
        $this->sign_in_as($role);

        $result = graphql(['query' => '{
            tags { nodes { name } }
            terms(where: { taxonomies: [TAG] }) { nodes { name } }
            first: tags(first: 1, where: { orderby: NAME, order: DESC }) { nodes { name } }
        }']);

        $this->assertArrayNotHasKey('errors', $result);
        $this->assertSame($visible, $this->names($result['data']['tags']['nodes']));
        $this->assertSame($visible, $this->names($result['data']['terms']['nodes']));
        $this->assertSame([end($visible)], $this->names($result['data']['first']['nodes']));
    }

    /**
     * @dataProvider readers
     */
    public function test_graphql_returns_one_tag_only_if_a_reader_can_see_it($role, $visible)
    {
        $this->sign_in_as($role);

        foreach ($this->tags as $name => $id) {
            $slug = get_term($id)->slug;
            $result = graphql(['query' => "{
                byId: tag(id: $id, idType: DATABASE_ID) { name }
                bySlug: tag(id: \"$slug\", idType: SLUG) { name }
            }"]);
            $expected = in_array($name, $visible, true) ? ['name' => $name] : null;
            $this->assertSame(['byId' => $expected, 'bySlug' => $expected], $result['data'], $name);
        }
    }

    /**
     * @dataProvider readers
     */
    public function test_a_tag_has_a_page_only_if_a_reader_can_see_it($role, $visible)
    {
        $this->sign_in_as($role);

        foreach ($this->tags as $name => $id) {
            $this->go_to(get_term_link($id));
            $shown = in_array($name, $visible, true);
            $this->assertSame(!$shown, is_404(), $name);
            $this->assertSame($shown, str_contains(wp_get_document_title(), $name), $name);
        }
    }

    public function test_a_hidden_tags_page_answers_404()
    {
        $status = null;
        add_filter('status_header', function ($header, $code) use (&$status) {
            $status = $code;

            return $header;
        }, 10, 2);

        $this->go_to(get_term_link($this->tags['On a private post']));

        $this->assertSame(404, $status);
    }

    public function test_the_page_of_a_tag_that_does_not_exist_is_still_a_404()
    {
        $this->go_to('/?tag=no-such-tag');

        $this->assertTrue(is_404());
    }

    public function deletions()
    {
        return [
            'a tag' => ['tag', 'deleteTag'],
            'a category' => ['category', 'deleteCategory'],
        ];
    }

    /**
     * @dataProvider deletions
     */
    public function test_graphql_names_what_an_editor_deletes($type, $mutation)
    {
        $this->sign_in_as('administrator');
        $id = self::factory()->$type->create(['name' => 'Going']);

        $result = graphql(['query' => "mutation { $mutation(input: { id: $id }) { $type { name } } }"]);

        $this->assertSame(['name' => 'Going'], $result['data'][$mutation][$type]);
    }

    public function test_graphql_still_hides_a_private_post()
    {
        $id = $this->create_post('private', []);

        $result = graphql(['query' => "{ post(id: $id, idType: DATABASE_ID) { title } }"]);

        $this->assertNull($result['data']['post']);
    }

    private function create_photo($parent, $taxonomy, $tag)
    {
        $photo = self::factory()->attachment->create(['post_parent' => $parent, 'post_mime_type' => 'image/jpeg']);
        wp_set_object_terms($photo, $tag, $taxonomy);
    }

    private function create_tagged_photos($taxonomy)
    {
        register_taxonomy($taxonomy, 'attachment', [
            'show_in_rest' => true,
            'update_count_callback' => '_update_generic_term_count',
        ]);
        $GLOBALS['wp_rest_server'] = null;
        $this->create_photo($this->create_post('private', []), $taxonomy, 'In a private post');
        $this->create_photo($this->create_post('publish', []), $taxonomy, 'In a published post');
        $this->create_photo(0, $taxonomy, 'In no post');
    }

    public function photo_readers()
    {
        return [
            'tags, signed out' => ['attachment_tag', null, ['In a published post', 'In no post']],
            'categories, signed out' => ['attachment_category', null, ['In a published post', 'In no post']],
            'tags, a contributor' => [
                'attachment_tag', 'contributor', ['In a private post', 'In a published post', 'In no post'],
            ],
        ];
    }

    /**
     * @dataProvider photo_readers
     */
    public function test_photo_tags_are_shown_only_if_a_reader_can_see_a_photo_with_them($taxonomy, $role, $visible)
    {
        $this->create_tagged_photos($taxonomy);
        $this->sign_in_as($role);

        $this->assertSame($visible, $this->names($this->rest("/wp/v2/$taxonomy")->get_data()));
        foreach (get_terms(['taxonomy' => $taxonomy]) as $term) {
            $shown = in_array($term->name, $visible, true);
            $response = $this->rest("/wp/v2/$taxonomy/$term->term_id");
            $this->assertSame($shown ? 200 : 404, $response->get_status(), $term->name);
            $this->go_to(get_term_link($term));
            $this->assertSame(!$shown, is_404(), $term->name);
        }
    }

    public function test_the_sitemap_leaves_out_a_tag_only_on_photos_in_private_posts()
    {
        $this->create_tagged_photos('attachment_tag');
        $hidden = get_term_by('name', 'In a private post', 'attachment_tag');
        $shown = get_term_by('name', 'In a published post', 'attachment_tag');

        $urls = wp_list_pluck((new \WP_Sitemaps_Taxonomies())->get_url_list(1, 'attachment_tag'), 'loc');

        $this->assertContains(get_term_link($shown), $urls);
        $this->assertNotContains(get_term_link($hidden), $urls);
    }
}
