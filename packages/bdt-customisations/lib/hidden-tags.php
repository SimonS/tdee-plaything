<?php

const BDT_TAG_TAXONOMIES = ['post_tag', 'attachment_tag', 'attachment_category'];

function bdt_hide_tags_from_readers($query_args)
{
    return current_user_can('edit_posts') ? $query_args : $query_args + ['bdt_only_published_tags' => true];
}

add_filter('terms_clauses', function ($clauses, $taxonomies, $args) {
    if (empty($args['bdt_only_published_tags'])) {
        return $clauses;
    }

    global $wpdb;
    $tag_taxonomies = "'" . implode("', '", BDT_TAG_TAXONOMIES) . "'";
    $clauses['where'] .= " AND (tt.taxonomy NOT IN ($tag_taxonomies) OR EXISTS (
        SELECT 1 FROM $wpdb->term_relationships AS tagged
        INNER JOIN $wpdb->posts AS item ON item.ID = tagged.object_id
        LEFT JOIN $wpdb->posts AS parent ON parent.ID = item.post_parent
        WHERE tagged.term_taxonomy_id = tt.term_taxonomy_id AND (
            item.post_status = 'publish'
            OR (item.post_status = 'inherit' AND (parent.ID IS NULL OR parent.post_status = 'publish'))
        )
    ))";

    return $clauses;
}, 10, 3);

function bdt_is_hidden_tag($term)
{
    return !current_user_can('edit_posts') && !get_terms([
        'include' => [$term->term_id],
        'hide_empty' => false,
        'bdt_only_published_tags' => true,
    ]);
}

foreach (BDT_TAG_TAXONOMIES as $taxonomy) {
    add_filter("rest_{$taxonomy}_query", 'bdt_hide_tags_from_readers');
    add_filter("rest_prepare_{$taxonomy}", function ($response, $term) {
        return bdt_is_hidden_tag($term)
            ? new WP_Error('rest_term_invalid', __('Term does not exist.'), ['status' => 404])
            : $response;
    }, 10, 2);
}

add_filter('rest_term_search_query', 'bdt_hide_tags_from_readers');
add_filter('wp_sitemaps_taxonomies_query_args', 'bdt_hide_tags_from_readers');
add_filter('graphql_term_object_connection_query_args', 'bdt_hide_tags_from_readers');

add_filter('graphql_data_is_private', function ($is_private, $model_name, $data) {
    return $is_private || ($data instanceof WP_Term && bdt_is_hidden_tag($data));
}, 10, 3);

add_filter('pre_handle_404', function ($handled, $query) {
    $term = $query->is_tag() || $query->is_tax() ? $query->get_queried_object() : null;
    if ($term instanceof WP_Term && bdt_is_hidden_tag($term)) {
        $query->set_404();
        status_header(404);
        nocache_headers();
    }

    return $handled;
}, 10, 2);
