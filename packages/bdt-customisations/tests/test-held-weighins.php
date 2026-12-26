<?php

class Test_Held_Weighins extends \WP_UnitTestCase
{
    public function setUp(): void
    {
        parent::setUp();

        bdt_register_weighin();
        global $wp_rest_server;
        $wp_rest_server = new \WP_REST_Server();
        do_action('rest_api_init');

        wp_set_current_user(self::factory()->user->create(array('role' => 'author')));
        update_option('admin_email', 'maintainer@example.org');
        reset_phpmailer_instance();
    }

    public function tearDown(): void
    {
        reset_phpmailer_instance();

        parent::tearDown();
    }

    private function given_weighin($time, $weight, $body_fat, $status = 'publish')
    {
        return self::factory()->post->create(
            array(
                'post_type' => 'bdt_weighin',
                'post_status' => $status,
                'meta_input' => array(
                    'weight' => $weight,
                    'body_fat_percentage' => $body_fat,
                    'weighin_time' => $time,
                ),
            )
        );
    }

    private function given_a_usual_week($count = 7)
    {
        $week = array(
            array(79, 20),
            array(80, 21),
            array(82.5, 24),
            array(79.5, 20.5),
            array(80, 21),
            array(82, 23.5),
            array(80, 21),
        );
        foreach (array_slice($week, 0, $count) as $i => list($weight, $body_fat)) {
            $this->given_weighin('2026-11-0' . ($i + 1) . 'T07:00:00+0000', $weight, $body_fat);
        }
    }

    private function post_weighin($weight, $body_fat, $path = '', $status = 'publish')
    {
        $request = new \WP_REST_Request('POST', '/wp/v2/bdt_weighin' . $path);
        $request->set_body_params(
            array_filter(
                array(
                    'meta' => array(
                        'weight' => (string) $weight,
                        'body_fat_percentage' => (string) $body_fat,
                        'weighin_time' => 'November 8, 2026 at 07:01AM',
                    ),
                    'status' => $status,
                )
            )
        );
        return rest_do_request($request);
    }

    private function emails()
    {
        return tests_retrieve_phpmailer_instance()->mock_sent;
    }

    private function assert_held($response)
    {
        $this->assertSame(201, $response->get_status());
        $this->assertSame('draft', get_post($response->get_data()['id'])->post_status);
        $this->assertCount(1, $this->emails());
    }

    private function assert_published($response)
    {
        $this->assertSame(201, $response->get_status());
        $this->assertSame('publish', get_post($response->get_data()['id'])->post_status);
        $this->assertCount(0, $this->emails());
    }

    public function test_holds_a_weighin_far_from_the_recent_ones()
    {
        $this->given_a_usual_week();

        $response = $this->post_weighin(95.2, 40.5);

        $this->assert_held($response);
        $this->assertSame(95.2, $response->get_data()['meta']['weight']);
    }

    public function test_publishes_a_weighin_near_the_recent_ones()
    {
        $this->given_a_usual_week();

        $this->assert_published($this->post_weighin(80.5, 21.5));
    }

    /**
     * @dataProvider limits
     */
    public function test_holds_only_beyond_either_limit($weight, $body_fat, $held)
    {
        $this->given_a_usual_week();

        $response = $this->post_weighin($weight, $body_fat);

        $held ? $this->assert_held($response) : $this->assert_published($response);
    }

    public function limits()
    {
        return array(
            'heavier by the limit' => array(84, 21, false),
            'heavier by more' => array(84.1, 21, true),
            'lighter by the limit' => array(76, 21, false),
            'lighter by more' => array(75.9, 21, true),
            'fatter by the limit' => array(80, 26, false),
            'fatter by more' => array(80, 26.1, true),
            'leaner by the limit' => array(80, 16, false),
            'leaner by more' => array(80, 15.9, true),
        );
    }

    public function test_leaves_held_weighins_out_of_the_median()
    {
        $this->given_a_usual_week();
        foreach (range(1, 7) as $minute) {
            $this->given_weighin("2026-11-07T08:0{$minute}:00+0000", 95, 40, 'draft');
        }

        $this->assert_published($this->post_weighin(80.5, 21.5));
    }

    public function test_counts_a_held_weighin_once_its_published()
    {
        $this->given_a_usual_week();
        $held = array();
        foreach (range(1, 4) as $minute) {
            $held[] = $this->given_weighin("2026-11-07T08:0{$minute}:00+0000", 95, 40, 'draft');
        }
        foreach ($held as $id) {
            wp_publish_post($id);
            $this->assertSame('publish', get_post_status($id));
        }

        $this->assert_published($this->post_weighin(95, 40));
    }

    public function test_compares_with_the_latest_seven_by_weighin_time()
    {
        $this->given_a_usual_week();
        foreach (range(1, 9) as $day) {
            $this->given_weighin("2025-11-0{$day}T07:00:00+0000", 95, 35);
        }

        $this->assert_published($this->post_weighin(80.5, 21.5));
    }

    public function test_publishes_anything_until_there_are_seven_to_compare_with()
    {
        $this->given_a_usual_week(6);

        $this->assert_published($this->post_weighin(95.2, 40.5));
    }

    public function test_emails_the_site_admin_what_was_held()
    {
        $this->given_a_usual_week();

        $id = $this->post_weighin(95.2, 40.5)->get_data()['id'];

        $email = $this->emails()[0];
        $this->assertSame('maintainer@example.org', $email['to'][0][0]);
        $this->assertSame('Weigh-in held: 95.2 kg', $email['subject']);
        $this->assertSame(
            array(
                "This weigh-in is far from your recent ones, so it's a draft on the site.",
                '',
                'Time: Sun 8 Nov 2026 07:01',
                'Weight: 95.2 kg (recent median 80 kg)',
                'Body fat: 40.5% (recent median 21%)',
                '',
                "Publish it if it's yours, or delete it: " . admin_url("post.php?post={$id}&action=edit"),
            ),
            explode("\n", trim(str_replace("\r\n", "\n", $email['body'])))
        );
    }

    public function test_emails_once_for_each_held_weighin()
    {
        $this->given_a_usual_week();

        $this->post_weighin(95.2, 40.5);
        $this->post_weighin(80.5, 21.5);
        $this->assertCount(1, $this->emails());

        $this->post_weighin(40, 30);
        $this->assertCount(2, $this->emails());
    }

    public function test_emails_nothing_for_a_usual_weighin_created_as_a_draft()
    {
        $this->given_a_usual_week();

        $response = $this->post_weighin(80.5, 21.5, '', 'draft');

        $this->assertSame('draft', get_post_status($response->get_data()['id']));
        $this->assertCount(0, $this->emails());
    }

    public function test_leaves_an_edited_weighin_as_it_is()
    {
        $this->given_a_usual_week();
        $id = $this->given_weighin('2026-11-08T07:01:00+0000', 80, 21);
        wp_set_current_user(self::factory()->user->create(array('role' => 'administrator')));

        $response = $this->post_weighin(95.2, 40.5, "/{$id}");

        $this->assertSame(200, $response->get_status());
        $this->assertSame('publish', get_post_status($id));
        $this->assertCount(0, $this->emails());
    }

    public function test_emails_nothing_when_a_held_weighin_is_edited()
    {
        $this->given_a_usual_week();
        $id = $this->given_weighin('2026-11-08T07:01:00+0000', 95.2, 40.5, 'draft');
        wp_set_current_user(self::factory()->user->create(array('role' => 'administrator')));

        $response = $this->post_weighin(95, 40.5, "/{$id}", null);

        $this->assertSame(200, $response->get_status());
        $this->assertSame('draft', get_post_status($id));
        $this->assertCount(0, $this->emails());
    }

    public function test_still_rejects_a_weighin_without_its_metadata()
    {
        $this->given_a_usual_week();

        $response = $this->post_weighin(80, '');

        $this->assertSame(400, $response->get_status());
        $this->assertCount(0, $this->emails());
    }
}
