<?php

namespace bdt;

const LETTERBOXD_NS = 'https://letterboxd.com';
const TMDB_NS = 'https://themoviedb.org';

function extract_image($html)
{
    $dom = new \DOMDocument();
    $dom->loadHTML($html);
    return $dom->getElementsByTagName("img")[0]->getAttribute("src");
}

function extract_review($html)
{
    // there is one flaw in this ingenious plan. I can never reference when
    // I have watched a film using this exact formatting. 👀
    if (preg_match("/Watched on (.*), \d{4}\./", $html)) {
        return false;
    }

    $dom = new \DOMDocument();
    $dom->loadHTML("<div>$html</div>");

    $xpath = new \DOMXPath($dom);

    foreach ($xpath->query('//*[not(node())]') as $node) {
        $node->parentNode->removeChild($node);
    }

    foreach ($xpath->query('//*[not(node())]') as $node) {
        $node->parentNode->removeChild($node);
    }

    return trim(substr($dom->saveXML($dom->getElementsByTagName('div')->item(0)), 5, -6));
}

function feed_value($item, $namespace, $tag)
{
    return $item->get_item_tags($namespace, $tag)[0]["data"] ?? null;
}

function extract_tmdb_meta($film)
{
    foreach (['movie', 'tv'] as $type) {
        $id = feed_value($film, TMDB_NS, "{$type}Id");
        if ($id) {
            return ['tmdb_type' => $type, 'tmdb_id' => $id];
        }
    }

    return [];
}

function get_updated_feeds()
{
    $feed_url = "https://letterboxd.com/simonscarfe/rss/";
    $feed = fetch_feed($feed_url);

    if (is_wp_error($feed)) {
        error_log("bdt_film: could not fetch feed {$feed_url}: " . $feed->get_error_message());
        return [];
    }

    $films = $feed->get_items();
    $updated = array_filter($films, function ($film) {
        return !(empty(feed_value($film, LETTERBOXD_NS, "filmTitle")) ||
            (new \WP_Query([
                'post_type' => 'bdt_film',
                'meta_key' => 'review_link',
                'meta_value' => $film->get_link()
            ]))->have_posts());
    });

    return array_map(function ($film) {
        return [
            "filmTitle" => feed_value($film, LETTERBOXD_NS, "filmTitle"),
            "watchedDate" => feed_value($film, LETTERBOXD_NS, "watchedDate"),
            "rating" => feed_value($film, LETTERBOXD_NS, "memberRating"),
            "link" => $film->get_link(),
            "filmYear" => feed_value($film, LETTERBOXD_NS, "filmYear"),
            "tmdbMeta" => extract_tmdb_meta($film),
            "image" => extract_image($film->get_description()),
            "review" => extract_review($film->get_description())
        ];
    }, $updated);
}
