<?php

function bdt_register_podcast_listen()
{
    $labels = array(
        'name'                  => 'Podcasts',
        'singular_name'         => 'Podcast',
        'add_new_item'          => 'Add New Podcast Listen',
    );
    $args = array(
        'labels'                => $labels,
        'menu_icon'          => 'dashicons-microphone',
        'has_archive'           => false,
        'public'                => true,
        'hierarchical'          => false,
        'supports'              => array('editor', 'thumbnail', 'custom-fields'),
        'rewrite'               => array('slug' => 'podcast_listen'),
        'show_in_rest'          => true,
        'rest_controller_class' => 'WP_REST_Posts_Controller',
        'rest_base' => 'bdt_podcast_listen',
        'show_in_graphql' => true,
        'graphql_single_name' => 'podcast',
        'graphql_plural_name' => 'podcasts',
    );

    register_post_type('bdt_podcast', $args);
    register_post_meta('bdt_podcast', 'podcast_title', array('type' => 'string', 'show_in_rest' => true, 'single' => true));
    register_post_meta('bdt_podcast', 'publish_date', array('type' => 'string', 'show_in_rest' => true, 'single' => true));
    register_post_meta('bdt_podcast', 'overcast_url', array('type' => 'string', 'show_in_rest' => true, 'single' => true));
    register_post_meta('bdt_podcast', 'source_url', array('type' => 'string', 'show_in_rest' => true, 'single' => true));
    register_post_meta('bdt_podcast', 'url', array('type' => 'string', 'show_in_rest' => true, 'single' => true));
    register_post_meta('bdt_podcast', 'listen_date', array('type' => 'string', 'show_in_rest' => true, 'single' => true));
    register_post_meta('bdt_podcast', 'feed_url', array('type' => 'string', 'show_in_rest' => true, 'single' => true));
    register_post_meta('bdt_podcast', 'feed_title', array('type' => 'string', 'show_in_rest' => true, 'single' => true));
    register_post_meta('bdt_podcast', 'feed_image', array('type' => 'string', 'show_in_rest' => true, 'single' => true));
}
add_action('init', 'bdt_register_podcast_listen', 0, 9);

function bdt_podcasts_by_source_url($source_url, $compare, $limit)
{
    return (new WP_Query([
        'post_type' => 'bdt_podcast',
        'meta_key' => 'source_url',
        'meta_value' => $source_url,
        'meta_compare' => $compare,
        'fields' => 'ids',
        'posts_per_page' => $limit,
    ]))->posts;
}

function bdt_without_query_string($url)
{
    return explode('?', $url, 2)[0];
}

function bdt_podcast_exists($source_url, $feed_url)
{
    if (bdt_podcasts_by_source_url($source_url, '=', 1)) {
        return true;
    }

    $episode = bdt_without_query_string($source_url);
    $is_private = bdt_is_private_podcast($feed_url, '');

    foreach (bdt_podcasts_by_source_url($episode, 'LIKE', -1) as $post_id) {
        if (
            bdt_without_query_string(get_post_meta($post_id, 'source_url', true)) === $episode
            && ($is_private || bdt_is_private_listen($post_id))
        ) {
            return true;
        }
    }

    return false;
}

function bdt_reject_duplicate_podcast($prepared_post, $request)
{
    if (!empty($prepared_post->ID)) {
        return $prepared_post;
    }

    $meta_data = $request->get_param('meta');
    $source_url = $meta_data['source_url'] ?? '';

    if ($source_url !== '' && bdt_podcast_exists($source_url, $meta_data['feed_url'] ?? '')) {
        return new WP_Error('duplicate_podcast', 'Podcast already exists', array('status' => 409));
    }

    return $prepared_post;
}

add_filter('rest_pre_insert_bdt_podcast', 'bdt_reject_duplicate_podcast', 10, 2);

function bdt_fetch_feed_without_notices($feed_url)
{
    $level = error_reporting();
    error_reporting($level & ~E_USER_NOTICE);
    try {
        return fetch_feed($feed_url);
    } finally {
        error_reporting($level);
    }
}

function bdt_redact_feed_url($message, $feed_url)
{
    $without_urls = preg_replace('#\S+://\S+#', '[feed URL]', $message);

    return str_ireplace((string) wp_parse_url($feed_url, PHP_URL_HOST), '[feed host]', $without_urls);
}

function bdt_feed_details_from_feed($post_id, $feed_url)
{
    $feed = bdt_fetch_feed_without_notices($feed_url);

    if (is_wp_error($feed)) {
        error_log("bdt_podcast {$post_id}: could not fetch its feed: " . bdt_redact_feed_url($feed->get_error_message(), $feed_url));
        return array();
    }

    return array(
        'feed_title' => $feed->get_title(),
        'feed_image' => preg_replace("/^http:/i", "https:", $feed->get_image_url()),
    );
}

function bdt_listens_latest_first($meta_query = [])
{
    return (new WP_Query([
        'post_type' => 'bdt_podcast',
        'fields' => 'ids',
        'posts_per_page' => -1,
        'meta_key' => 'listen_date',
        'orderby' => 'meta_value',
        'meta_query' => $meta_query,
    ]))->posts;
}

function bdt_latest_feed_detail($feed_url, $meta_key)
{
    $listens = bdt_listens_latest_first([
        ['key' => 'feed_url', 'value' => $feed_url],
        ['key' => $meta_key, 'value' => '', 'compare' => '!='],
    ]);

    return $listens ? get_post_meta($listens[0], $meta_key, true) : '';
}

function bdt_feed_details_from_listens($feed_url)
{
    $feed_title = bdt_latest_feed_detail($feed_url, 'feed_title');

    if (!$feed_title) {
        return array();
    }

    return array(
        'feed_title' => $feed_title,
        'feed_image' => bdt_latest_feed_detail($feed_url, 'feed_image'),
    );
}

function bdt_save_missing_feed_details($post_id, $details)
{
    foreach (array_filter($details) as $meta_key => $value) {
        if (!get_post_meta($post_id, $meta_key, true)) {
            update_post_meta($post_id, $meta_key, $value);
        }
    }
}

function new_podcast($post, $request, $update)
{
    $feed_url = get_post_meta($post->ID, 'feed_url', true);
    $details = bdt_feed_details_from_feed($post->ID, $feed_url);

    if (empty($details['feed_title'])) {
        $details = bdt_feed_details_from_listens($feed_url) ?: $details;
    }

    bdt_save_missing_feed_details($post->ID, $details);
}

add_action('rest_after_insert_bdt_podcast', 'new_podcast', 10, 3);

function bdt_fill_in_feed_details($limit = null)
{
    $is_unnamed = fn($post_id) => !get_post_meta($post_id, 'feed_title', true);
    $result = array('filled' => array(), 'unfilled' => array());

    foreach (array_slice(array_filter(bdt_listens_latest_first(), $is_unnamed), 0, $limit) as $post_id) {
        $feed_url = get_post_meta($post_id, 'feed_url', true);
        $details = bdt_feed_details_from_listens($feed_url) ?: bdt_feed_details_from_feed($post_id, $feed_url);

        bdt_save_missing_feed_details($post_id, $details);
        $result[$is_unnamed($post_id) ? 'unfilled' : 'filled'][] = $post_id;
    }

    return $result;
}

add_filter('manage_bdt_podcast_posts_columns', 'bdt_podcast_filter_posts_columns');

function bdt_podcast_filter_posts_columns($columns)
{
    $columns = array(
        'cb' => $columns['cb'],
        'image' => __('Image'),
        'podcast_title' => __('Podcast Title'),
        'listen_date' => __('Listen Date')
    );

    return $columns;
}

add_action('manage_bdt_podcast_posts_custom_column', 'bdt_podcast_column', 10, 2);
function bdt_podcast_column($column, $post_id)
{
    if ('image' === $column) {
        $img = get_post_meta($post_id, 'feed_image', true);

        echo '<img src="' . esc_url($img) . '" style="max-width:100px;">';
    }

    if ($column === 'podcast_title') {
        $title = get_post_meta($post_id, 'podcast_title', true);

        echo esc_html($title);
    }

    if ($column === 'listen_date') {
        $listen_date = get_post_meta($post_id, 'listen_date', true);

        echo esc_html($listen_date);
    }
}

add_filter('manage_edit-bdt_podcast_sortable_columns', 'bdt_podcast_sortable_columns');
function bdt_podcast_sortable_columns($columns)
{
    $columns['podcast_title'] = 'podcast_title';
    $columns['listen_date'] = 'listen_date';
    return $columns;
}

add_action('pre_get_posts', 'bdt_posts_orderby');
function bdt_posts_orderby($query)
{
    if (!is_admin() || !$query->is_main_query() || $query->get('post_type') !== 'bdt_podcast') {
        return;
    }

    if ($query->get('orderby') === 'podcast_title') {
        $query->set('orderby', 'meta_value');
        $query->set('meta_key', 'podcast_title');
    }

    if ($query->get('orderby') === 'listen_date' || $query->get('orderby') === '') {
        $query->set('orderby', 'meta_value');
        $query->set('meta_key', 'listen_date');
        $query->set('meta_type', 'DATE');
    }
}

// ---- GraphQL set-up
function bdt_decode_entities($text)
{
    return html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

add_action('graphql_register_types', function () {
    $post_types = WPGraphQL::get_allowed_post_types();
    $type_name = get_post_type_object($post_types['bdt_podcast'])->graphql_single_name;

    register_graphql_field($type_name, 'podcastTitle', [
        'type' => 'string',
        'description' => __('Name of podcast episode'),
        'resolve' => function ($post) {
            return get_post_meta($post->ID, 'podcast_title', true);
        },
    ]);

    register_graphql_field($type_name, 'publishDate', [
        'type' => 'string',
        'description' => __('Publish date of podcast episode'),
        'resolve' => function ($post) {
            return get_post_meta($post->ID, 'publish_date', true);
        },
    ]);

    register_graphql_field($type_name, 'sourceURL', [
        'type' => 'string',
        'description' => __('Direct link to the episode MP3'),
        'resolve' => function ($post) {
            return bdt_public_podcast_link($post->ID, 'source_url');
        },
    ]);

    register_graphql_field($type_name, 'overcastURL', [
        'type' => 'string',
        'description' => __('Link to the overcast enclosure for an episode'),
        'resolve' => function ($post) {
            return bdt_public_podcast_link($post->ID, 'overcast_url');
        },
    ]);

    register_graphql_field($type_name, 'episodeURL', [
        'type' => 'string',
        'description' => __('Link to the URL as listed for that episode'),
        'resolve' => function ($post) {
            return bdt_public_podcast_link($post->ID, 'url');
        },
    ]);

    register_graphql_field($type_name, 'listenDate', [
        'type' => 'string',
        'description' => __('Date listened to'),
        'resolve' => function ($post) {
            return get_post_meta($post->ID, 'listen_date', true);
        },
    ]);

    register_graphql_field($type_name, 'feedURL', [
        'type' => 'string',
        'description' => __('Podcast RSS feed URL'),
        'resolve' => function ($post) {
            return bdt_public_podcast_link($post->ID, 'feed_url');
        },
    ]);

    register_graphql_field($type_name, 'feedTitle', [
        'type' => 'string',
        'description' => __('Title of podcast this episode is from'),
        'resolve' => function ($post) {
            return bdt_decode_entities(bdt_public_podcast_feed_title($post->ID));
        },
    ]);

    register_graphql_field($type_name, 'isPrivate', [
        'type' => ['non_null' => 'Boolean'],
        'description' => __('Whether the podcast comes from a private feed'),
        'resolve' => function ($post) {
            return bdt_is_private_listen($post->ID);
        },
    ]);

    register_graphql_field($type_name, 'feedImage', [
        'type' => 'string',
        'description' => __('Thumbnail for podcast'),
        'resolve' => function ($post) {
            return bdt_decode_entities(get_post_meta($post->ID, 'feed_image', true));
        },
    ]);


    add_filter('graphql_PostObjectsConnectionOrderbyEnum_values', function ($values) {
        $values['LISTEN_DATE'] = [
            'value'       => 'listen_date',
            'description' => __('Order by podcast listen date', 'bdt'),
        ];
        return $values;
    });

    add_filter('graphql_post_object_connection_query_args', function ($query_args, $source, $input) {
        if (isset($input['where']['orderby']) && is_array($input['where']['orderby'])) {
            foreach ($input['where']['orderby'] as $orderby) {
                if (!isset($orderby['field']) || 'listen_date' !== $orderby['field']) {
                    continue;
                }

                $query_args['meta_key'] = 'listen_date';
                $query_args['meta_type'] = 'DATE';
                $query_args['orderby'] = 'meta_value';
                $query_args['order'] = $orderby['order'];
            }
        }

        return $query_args;
    }, 10, 3);
});

add_filter('graphql_connection_max_query_amount', function ($max_amount, $source, $args, $context, $info) {
    return $info->fieldName === 'podcasts' ? 500 : $max_amount;
}, 10, 5);
