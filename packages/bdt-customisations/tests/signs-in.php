<?php

namespace bdt;

trait SignsIn
{
    private function sign_in_as($role)
    {
        wp_set_current_user($role ? self::factory()->user->create(['role' => $role]) : 0);
    }
}
