<?php

class PostFormatsTest extends \WP_UnitTestCase
{
    /**
     * @testWith ["link"]
     *           ["aside"]
     *           ["status"]
     */
    public function test_a_post_can_have_the_format($format)
    {
        $this->assertTrue(current_theme_supports('post-formats', $format));
    }

    public function test_other_formats_are_not_offered()
    {
        $this->assertFalse(current_theme_supports('post-formats', 'video'));
    }
}
