<?php

require __DIR__ . '/config.php';
require __DIR__ . '/storage.php';

header('Content-Type: application/json');
header('Cache-Control: no-store');

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['error' => 'method not allowed']);
}

$auth = '';
if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
    $auth = $_SERVER['HTTP_AUTHORIZATION'];
} elseif (function_exists('apache_request_headers')) {
    $headers = apache_request_headers();
    foreach ($headers as $name => $value) {
        if (strcasecmp($name, 'Authorization') === 0) {
            $auth = $value;
            break;
        }
    }
}

if (stripos($auth, 'Bearer ') !== 0 || !hash_equals(API_TOKEN, substr($auth, 7))) {
    respond(401, ['error' => 'unauthorized']);
}

$watts = null;
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
$body = file_get_contents('php://input');

if (stripos($contentType, 'application/json') !== false) {
    $parsed = json_decode($body, true);
    if (is_array($parsed) && isset($parsed['watts'])) {
        $watts = $parsed['watts'];
    }
} elseif (isset($_POST['watts'])) {
    $watts = $_POST['watts'];
} else {
    parse_str($body, $form);
    if (isset($form['watts'])) {
        $watts = $form['watts'];
    }
}

if (!is_numeric($watts)) {
    respond(400, ['error' => 'watts missing or not numeric']);
}

$watts = (float) $watts;
if ($watts < 0 || $watts > 50000) {
    respond(400, ['error' => 'watts out of range']);
}

try {
    $state = storage_append($watts);
} catch (Throwable $e) {
    respond(500, ['error' => 'storage failure']);
}

respond(200, [
    'ok'         => true,
    'current'    => $state['current'],
    'updated_at' => $state['updated_at'],
]);
