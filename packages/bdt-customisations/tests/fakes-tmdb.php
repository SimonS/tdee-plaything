<?php

namespace bdt;

trait FakesTmdb
{
    private $tmdb_requests = [];
    private $tmdb_failure = null;

    public function set_up()
    {
        parent::set_up();
        add_filter('pre_http_request', [$this, 'answer_as_tmdb'], 10, 3);
    }

    public function answer_as_tmdb($response, $args, $url)
    {
        if (wp_parse_url($url, PHP_URL_HOST) !== 'api.themoviedb.org') {
            return $response;
        }

        $path = str_replace('/3/', '', wp_parse_url($url, PHP_URL_PATH));
        parse_str(wp_parse_url($url, PHP_URL_QUERY), $params);
        $this->tmdb_requests[] = $path;

        if ($this->tmdb_failure) {
            return $this->tmdb_failure;
        }

        if ($params['api_key'] !== TMDB_API_KEY) {
            return ['response' => ['code' => 401], 'body' => ''];
        }

        $name = $path === 'search/movie' ? "search-{$params['query']}-{$params['year']}" : str_replace('/', '-', $path);
        $body = file_get_contents(__DIR__ . "/fixtures/$name.json");

        return [
            'response' => ['code' => str_contains($body, 'status_code') ? 401 : 200],
            'body' => $body,
        ];
    }
}
