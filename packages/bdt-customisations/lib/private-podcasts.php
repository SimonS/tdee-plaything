<?php

function bdt_normalise_feed_url($feed_url)
{
    return rtrim(preg_replace('#^https?://#i', '', trim($feed_url)), '/');
}

function bdt_private_podcast_feeds()
{
    $lines = explode("\n", get_option('bdt_private_podcast_feeds', ''));

    return array_filter(array_map('bdt_normalise_feed_url', $lines));
}

function bdt_is_private_podcast($feed_url, $feed_title)
{
    return str_contains($feed_url, '?')
        || str_contains((string) wp_parse_url($feed_url, PHP_URL_PATH), '/private/')
        || str_contains($feed_title, '(private feed for')
        || in_array(bdt_normalise_feed_url($feed_url), bdt_private_podcast_feeds(), true);
}

function bdt_is_private_listen($post_id)
{
    return bdt_is_private_podcast(
        get_post_meta($post_id, 'feed_url', true),
        get_post_meta($post_id, 'feed_title', true)
    );
}

function bdt_hides_podcast_links($post_id)
{
    return bdt_is_private_listen($post_id) && !current_user_can('edit_post', $post_id);
}

function bdt_podcast_link($post_id, $meta_key)
{
    return bdt_hides_podcast_links($post_id) ? null : get_post_meta($post_id, $meta_key, true);
}

function bdt_podcast_feed_title($post_id)
{
    $feed_title = get_post_meta($post_id, 'feed_title', true);

    return bdt_hides_podcast_links($post_id)
        ? preg_replace('/\s*\(private feed for.*/s', '', $feed_title)
        : $feed_title;
}

add_action('rest_api_init', function () {
    register_rest_field('bdt_podcast', 'is_private', [
        'get_callback' => function () {
            return bdt_is_private_listen(get_the_ID());
        },
        'schema' => [
            'description' => __('Whether the podcast comes from a private feed'),
            'type' => 'boolean',
            'readonly' => true,
        ],
    ]);
});

add_filter('rest_prepare_bdt_podcast', function ($response, $post) {
    $data = $response->get_data();

    if (!isset($data['meta']) || !bdt_hides_podcast_links($post->ID)) {
        return $response;
    }

    foreach (['overcast_url', 'source_url', 'url', 'feed_url'] as $meta_key) {
        $data['meta'][$meta_key] = '';
    }
    $data['meta']['feed_title'] = bdt_podcast_feed_title($post->ID);
    $response->set_data($data);

    return $response;
}, 10, 2);

function bdt_register_private_podcast_feeds_setting()
{
    register_setting('reading', 'bdt_private_podcast_feeds', ['type' => 'string']);
    add_settings_field(
        'bdt_private_podcast_feeds',
        __('Private podcast feeds'),
        'bdt_private_podcast_feeds_field',
        'reading',
        'default',
        ['label_for' => 'bdt_private_podcast_feeds']
    );
}
add_action('admin_init', 'bdt_register_private_podcast_feeds_setting');

function bdt_private_podcast_feeds_field()
{
    ?>
    <textarea name="bdt_private_podcast_feeds" id="bdt_private_podcast_feeds" rows="5" class="large-text code"><?php echo esc_textarea(get_option('bdt_private_podcast_feeds', '')); ?></textarea>
    <p class="description">One feed URL per line. Past and future listens to these feeds are shown without links. The Playground changes at its next build.</p>
    <?php
}
