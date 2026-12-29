<?php

namespace bdt;

trait ServesLetterboxdFeed
{
    private function serve_letterboxd_feed($response = null)
    {
        $response ??= [
            'headers' => ['content-type' => 'application/rss+xml'],
            'body' => file_get_contents(__DIR__ . '/fixtures/letterboxd.rss'),
            'response' => ['code' => 200, 'message' => 'OK'],
            'cookies' => [],
            'filename' => null,
        ];
        add_filter('pre_http_request', function ($preempt, $args, $url) use ($response) {
            return $url === 'https://letterboxd.com/simonscarfe/rss/' ? $response : $preempt;
        }, 10, 3);
    }
}
