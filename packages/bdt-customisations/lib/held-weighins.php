<?php

const BDT_WEIGHINS_COMPARED = 7;
const BDT_FURTHEST_WEIGHT_KG = 4;
const BDT_FURTHEST_BODY_FAT_POINTS = 5;

function bdt_recent_median()
{
    $recent = get_posts(
        array(
            'post_type' => 'bdt_weighin',
            'post_status' => 'publish',
            'numberposts' => BDT_WEIGHINS_COMPARED,
            'meta_key' => 'weighin_time',
            'orderby' => 'meta_value',
            'order' => 'DESC',
        )
    );
    if (count($recent) < BDT_WEIGHINS_COMPARED) {
        return null;
    }

    $median = function ($meta_key) use ($recent) {
        $values = array_map(fn($weighin) => (float) get_post_meta($weighin->ID, $meta_key, true), $recent);
        sort($values);
        return $values[intdiv(count($values), 2)];
    };

    return array(
        'weight' => $median('weight'),
        'body_fat_percentage' => $median('body_fat_percentage'),
    );
}

function bdt_is_outlying($meta, $median)
{
    return $median && (
        abs($meta['weight'] - $median['weight']) > BDT_FURTHEST_WEIGHT_KG
        || abs($meta['body_fat_percentage'] - $median['body_fat_percentage']) > BDT_FURTHEST_BODY_FAT_POINTS
    );
}

add_filter('rest_pre_insert_bdt_weighin', 'bdt_hold_outlying_weighin', 11, 2);
function bdt_hold_outlying_weighin($prepared_post, $request)
{
    if (is_wp_error($prepared_post) || isset($prepared_post->ID)) {
        return $prepared_post;
    }

    if (bdt_is_outlying($request->get_param('meta'), bdt_recent_median())) {
        $prepared_post->post_status = 'draft';
    }

    return $prepared_post;
}

add_action('rest_after_insert_bdt_weighin', 'bdt_report_held_weighin', 10, 3);
function bdt_report_held_weighin($post, $request, $creating)
{
    if (!$creating || 'draft' !== $post->post_status) {
        return;
    }

    $median = bdt_recent_median();
    if (bdt_is_outlying($request->get_param('meta'), $median)) {
        bdt_email_held_weighin($post->ID, $median);
    }
}

function bdt_email_held_weighin($post_id, $median)
{
    $weight = get_post_meta($post_id, 'weight', true);
    $body_fat = get_post_meta($post_id, 'body_fat_percentage', true);
    $time = new DateTime(get_post_meta($post_id, 'weighin_time', true));

    wp_mail(
        get_option('admin_email'),
        "Weigh-in held: {$weight} kg",
        implode(
            "\n",
            array(
                "This weigh-in is far from your recent ones, so it's a draft on the site.",
                '',
                "Time: {$time->format('D j M Y H:i')}",
                "Weight: {$weight} kg (recent median {$median['weight']} kg)",
                "Body fat: {$body_fat}% (recent median {$median['body_fat_percentage']}%)",
                '',
                "Publish it if it's yours, or delete it: " . admin_url("post.php?post={$post_id}&action=edit"),
            )
        )
    );
}
