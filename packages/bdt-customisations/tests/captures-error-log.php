<?php

namespace bdt;

trait CapturesErrorLog
{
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
}
