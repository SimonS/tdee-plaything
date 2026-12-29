<?php

namespace bdt;

const TRANSIENT_NS = 'bdt_meta';

function film_transient_key($title, $year)
{
    return TRANSIENT_NS . '_' . sanitize_title_with_dashes($title) . "_{$year}";
}

function fetchMovieMetaData($title, $year = 2012)
{
    $transientKey = film_transient_key($title, $year);

    $cached = get_transient($transientKey);
    if ($cached) {
        return $cached;
    }

    $imageWidth = 154;
    $apiKey = TMDB_API_KEY;
    $searchResults = json_decode(wp_remote_get("https://api.themoviedb.org/3/search/movie?year=$year&query=$title&api_key=$apiKey")['body']);

    if (empty($searchResults->results)) {
        return array();
    }

    $id = $searchResults->results[0]->id;
    $rawMovieMetadata = json_decode(wp_remote_get("https://api.themoviedb.org/3/movie/{$id}?api_key=$apiKey")['body']);

    $result = array(
        'runtime' => $rawMovieMetadata->runtime,
        'original_language' => $rawMovieMetadata->original_language,
        'image' => "https://image.tmdb.org/t/p/w$imageWidth{$rawMovieMetadata->poster_path}"
    );

    set_transient($transientKey, $result, YEAR_IN_SECONDS);

    return $result;
}

function get_from_tmdb($path, $params = [])
{
    $query = http_build_query($params + ['api_key' => TMDB_API_KEY]);
    $response = wp_remote_get("https://api.themoviedb.org/3/{$path}?{$query}");

    if (is_wp_error($response)) {
        return $response;
    }

    $status = wp_remote_retrieve_response_code($response);
    if ($status === 404) {
        return null;
    }
    if ($status !== 200) {
        return new \WP_Error('tmdb_error', "TMDB answered {$status}");
    }

    return json_decode(wp_remote_retrieve_body($response)) ?? new \WP_Error('tmdb_error', 'TMDB answered 200 without JSON');
}

function find_tmdb_id($title, $year)
{
    $found = get_from_tmdb('search/movie', ['year' => $year, 'query' => $title]);

    return is_wp_error($found) ? $found : ($found->results[0]->id ?? null);
}

function get_film_details($tmdb_type, $tmdb_id)
{
    $film = get_from_tmdb("{$tmdb_type}/{$tmdb_id}");

    if (!$film || is_wp_error($film)) {
        return $film;
    }

    return [
        'poster' => $film->poster_path ? "https://image.tmdb.org/t/p/w154{$film->poster_path}" : '',
        'runtime' => $film->runtime ?? 0,
        'original_language' => $film->original_language,
    ];
}
