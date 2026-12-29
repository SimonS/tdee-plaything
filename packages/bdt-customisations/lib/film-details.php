<?php

use function bdt\film_transient_key;
use function bdt\find_tmdb_id;
use function bdt\get_film_details;

const BDT_WITHOUT_FILM_DETAILS = ['key' => 'original_language', 'compare' => 'NOT EXISTS'];

function bdt_film_ids($query)
{
    return get_posts($query + [
        'post_type' => 'bdt_film',
        'post_status' => 'any',
        'fields' => 'ids',
        'posts_per_page' => -1,
    ]);
}

function bdt_look_up_film($post_id)
{
    $tmdb_id = get_post_meta($post_id, 'tmdb_id', true)
        ?: find_tmdb_id(get_post_meta($post_id, 'film_title', true), get_post_meta($post_id, 'year', true));

    if (!$tmdb_id || is_wp_error($tmdb_id)) {
        return $tmdb_id;
    }

    update_post_meta($post_id, 'tmdb_id', $tmdb_id);

    return get_film_details($tmdb_id);
}

function bdt_save_film_details($post_id)
{
    $details = bdt_look_up_film($post_id);

    if (!$details) {
        return 'not_found';
    }

    if (is_wp_error($details)) {
        error_log("bdt_film {$post_id}: could not fetch its TMDB details: " . $details->get_error_message());
        return 'failed';
    }

    foreach ($details as $meta_key => $value) {
        update_post_meta($post_id, $meta_key, $value);
    }

    return 'filled';
}

function bdt_retry_film_details()
{
    $films = bdt_film_ids(['meta_query' => [
        ['key' => 'tmdb_id', 'compare' => 'EXISTS'],
        BDT_WITHOUT_FILM_DETAILS,
    ]]);

    array_map('bdt_save_film_details', $films);
}

function bdt_stored_film_meta($post_id)
{
    return [
        'runtime' => (int) get_post_meta($post_id, 'runtime', true),
        'original_language' => get_post_meta($post_id, 'original_language', true),
        'image' => get_post_meta($post_id, 'poster', true),
    ];
}

function bdt_fill_in_film_details($post_id = null)
{
    $films = bdt_film_ids($post_id ? ['post__in' => [$post_id]] : ['meta_query' => [BDT_WITHOUT_FILM_DETAILS]]);
    $report = ['filled' => [], 'not_found' => [], 'failed' => [], 'changed' => []];

    foreach ($films as $film) {
        $title = get_post_meta($film, 'film_title', true);
        $outcome = bdt_save_film_details($film);
        $report[$outcome][$film] = $title;

        $cached = get_transient(film_transient_key($title, get_post_meta($film, 'year', true)));
        $stored = bdt_stored_film_meta($film);
        if ($outcome === 'filled' && $cached && $cached != $stored) {
            $report['changed'][$film] = ['title' => $title, 'cached' => $cached, 'stored' => $stored];
        }
    }

    return $report;
}
