<?php
namespace bdt;

use DMS\PHPUnitExtensions\ArraySubset\Assert;

if (! class_exists('SimplePie', false)) {
    require_once ABSPATH . WPINC . '/class-simplepie.php';
}

function fetch_feed()
{
    if (LetterboxdFetcherTest::$fetch_error) {
        return LetterboxdFetcherTest::$fetch_error;
    }
    $file = new \SimplePie_File(dirname(__FILE__) . '/fixtures/letterboxd.rss');
    $feed = new \SimplePie();
    $feed->set_file($file);
    $feed->init();
    return $feed;
}

require_once dirname(dirname(__FILE__)) . '/lib/letterboxd-fetcher.php';
class LetterboxdFetcherTest extends \WP_UnitTestCase
{
    public static $fetch_error = null;

    public function tear_down()
    {
        self::$fetch_error = null;
        parent::tear_down();
    }

    private function capture_error_log(callable $action)
    {
        $log = tempnam(sys_get_temp_dir(), 'php-error-log');
        $previous_log = ini_set('error_log', $log);
        try {
            $result = $action();
        } finally {
            ini_set('error_log', $previous_log);
        }
        $logged = file_get_contents($log);
        unlink($log);

        return [$result, $logged];
    }

    public function test_returns_no_films_when_the_feed_cannot_be_fetched()
    {
        self::$fetch_error = new \WP_Error('http_request_failed', 'cURL error 28: Operation timed out');

        [$films, $logged] = $this->capture_error_log(fn() => get_updated_feeds());

        $this->assertSame([], $films);
        $this->assertStringContainsString('https://letterboxd.com/simonscarfe/rss/', $logged);
        $this->assertStringContainsString('cURL error 28: Operation timed out', $logged);
    }

    public function test_excludes_non_watches()
    {
        $this->assertEquals(4, count(get_updated_feeds()));
    }

    public function test_excludes_previous_watches()
    {
        $this->factory->post->create(array('post_type' => 'bdt_film', 'meta_input' => [
            'review_link' => 'https://letterboxd.com/simonscarfe/film/nina-conti-her-masters-voice/'
        ]));
        $this->assertEquals(3, count(get_updated_feeds()));
    }
    
    public function test_maps_to_correct_fields()
    {
        $film = get_updated_feeds()[0];
        Assert::assertArraySubset(array(
            'filmTitle' => 'Nina Conti: Her Master\'s Voice',
            'watchedDate' => '2020-12-24',
            'rating' => '4.0',
            'link' => 'https://letterboxd.com/simonscarfe/film/nina-conti-her-masters-voice/',
            'filmYear' => '2012'
        ), $film);
    }
    
    public function test_pulls_in_image()
    {
        $film = get_updated_feeds()[0];
        Assert::assertArraySubset(array(
            'image' => 'https://a.ltrbxd.com/resized/film-poster/7/9/8/4/5/79845-nina-conti-her-master-s-voice-0-500-0-750-crop.jpg?k=32fa68989e',
        ), $film);
    }
    
    public function test_pulls_in_review()
    {
        $film = get_updated_feeds()[1];
        Assert::assertArraySubset(array(
            'review' => '<p>Lovely</p>',
        ), $film);
    }
    
    public function test_preserves_formatting()
    {
        $film = get_updated_feeds()[2];
        Assert::assertArraySubset(array(
            'review' => '<p>Separate</p><p>P</p><p>tags.</p>',
        ), $film);
    }
    
    public function test_ignores_non_reviews()
    {
        $film = get_updated_feeds()[0];
        Assert::assertArraySubset(array(
            'review' => false,
        ), $film);
    }
}
