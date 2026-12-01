<?php

declare(strict_types=1);

$directories = [
    __DIR__.'/../bootstrap/cache',
    __DIR__.'/../storage/app/private',
    __DIR__.'/../storage/app/public',
    __DIR__.'/../storage/framework/cache/data',
    __DIR__.'/../storage/framework/sessions',
    __DIR__.'/../storage/framework/views',
    __DIR__.'/../storage/logs',
];

foreach ($directories as $directory) {
    if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
        throw new RuntimeException("Unable to create Laravel runtime directory: {$directory}");
    }

    $probe = @tempnam($directory, '.safestay-write-check-');
    if ($probe === false) {
        throw new RuntimeException("Laravel runtime directory is not writable: {$directory}");
    }

    @unlink($probe);
}
