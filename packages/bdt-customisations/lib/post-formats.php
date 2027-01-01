<?php

add_action('after_setup_theme', function () {
    add_theme_support('post-formats', ['link', 'aside', 'status']);
});
