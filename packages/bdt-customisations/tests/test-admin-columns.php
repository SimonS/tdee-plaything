<?php

class AdminColumnsTest extends \WP_UnitTestCase
{
    private function column_output($action, $post_type, $column, $meta)
    {
        global $post;
        $post = self::factory()->post->create_and_get(['post_type' => $post_type, 'meta_input' => $meta]);
        ob_start();
        do_action($action, $column, $post->ID);

        return ob_get_clean();
    }

    public function escaped_columns()
    {
        $html = '<script>alert(1)</script>';
        $escaped = '&lt;script&gt;alert(1)&lt;/script&gt;';
        $podcasts = 'manage_bdt_podcast_posts_custom_column';
        $posts = 'manage_posts_custom_column';

        return [
            'podcast title' => [$podcasts, 'bdt_podcast', 'podcast_title', 'podcast_title', $html, $escaped],
            'podcast listen date' => [$podcasts, 'bdt_podcast', 'listen_date', 'listen_date', $html, $escaped],
            'film rating' => [$posts, 'bdt_film', 'rating', 'rating', $html, $escaped],
            'weight' => [$posts, 'bdt_weighin', 'weight', 'weight', $html, $escaped],
            'a stored entity' => [
                $podcasts, 'bdt_podcast', 'podcast_title', 'podcast_title', 'Q&amp;A', 'Q&amp;A',
            ],
            'film watched date' => [
                $posts, 'bdt_film', 'watched_date', 'watched_date', '2026-12-24', '2026/12/24',
            ],
            'weigh-in date' => [
                $posts, 'bdt_weighin', 'weighin_date', 'weighin_time', '2026-12-24T07:05:09+0000', '2026/12/24 07:05:09',
            ],
        ];
    }

    /**
     * @dataProvider escaped_columns
     */
    public function test_column_text_is_escaped($action, $post_type, $column, $meta_key, $stored, $shown)
    {
        $this->assertSame($shown, $this->column_output($action, $post_type, $column, [$meta_key => $stored]));
    }

    public function images()
    {
        return [
            'a plain URL' => ['https://example.com/art.jpg', 'https://example.com/art.jpg'],
            'a stored entity' => ['https://example.com/art.jpg?a=1&amp;b=2', 'https://example.com/art.jpg?a=1&#038;b=2'],
            'a quote that would close the attribute' => [
                'https://example.com/art.jpg" onerror="alert(1)',
                'https://example.com/art.jpg%20onerror=alert(1)',
            ],
            'a script URL' => ['javascript:alert(1)', ''],
        ];
    }

    /**
     * @dataProvider images
     */
    public function test_podcast_image_url_is_escaped($stored, $src)
    {
        $this->assertSame(
            '<img src="' . $src . '" style="max-width:100px;">',
            $this->column_output(
                'manage_bdt_podcast_posts_custom_column',
                'bdt_podcast',
                'image',
                ['feed_image' => $stored]
            )
        );
    }
}
