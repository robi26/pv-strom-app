<?php

function storage_path(): string
{
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        mkdir($dir, 0700, true);
    }
    return $dir . '/today.json';
}

function storage_empty_state(): array
{
    return [
        'date'       => date('Y-m-d'),
        'current'    => 0,
        'updated_at' => null,
        'history'    => [],
    ];
}

function storage_load(): array
{
    $path = storage_path();
    if (!file_exists($path)) {
        return storage_empty_state();
    }

    $fp = fopen($path, 'rb');
    if (!$fp) {
        return storage_empty_state();
    }

    flock($fp, LOCK_SH);
    $raw = stream_get_contents($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    $state = json_decode($raw, true);
    if (!is_array($state) || empty($state['date'])) {
        return storage_empty_state();
    }

    if ($state['date'] !== date('Y-m-d')) {
        $fresh = storage_empty_state();
        $fresh['current'] = 0;
        return $fresh;
    }

    return $state;
}

function storage_append(float $watts): array
{
    $path = storage_path();
    $fp = fopen($path, 'c+b');
    if (!$fp) {
        throw new RuntimeException('Cannot open storage file');
    }

    flock($fp, LOCK_EX);

    $raw = stream_get_contents($fp);
    $state = json_decode($raw, true);
    if (!is_array($state) || empty($state['date']) || $state['date'] !== date('Y-m-d')) {
        $state = storage_empty_state();
    }

    $state['current']    = (int) round($watts);
    $state['updated_at'] = date('c');
    $state['history'][]  = [
        't' => $state['updated_at'],
        'w' => (int) round($watts),
    ];

    $tmp = $path . '.tmp';
    if (file_put_contents($tmp, json_encode($state, JSON_UNESCAPED_SLASHES)) === false) {
        throw new RuntimeException('Cannot write storage tmp file');
    }
    if (!rename($tmp, $path)) {
        @unlink($tmp);
        throw new RuntimeException('Cannot rename storage tmp file');
    }

    flock($fp, LOCK_UN);
    fclose($fp);

    return $state;
}
