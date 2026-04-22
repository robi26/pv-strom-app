<?php

require __DIR__ . '/storage.php';

header('Content-Type: application/json');
header('Cache-Control: no-store');

$state = storage_load();

echo json_encode([
    'current'    => (int) $state['current'],
    'updated_at' => $state['updated_at'],
    'date'       => $state['date'],
    'history'    => $state['history'],
    'max'        => 12000,
]);
