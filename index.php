<?php

declare(strict_types=1);

$requestUri = $_SERVER['REQUEST_URI'] ?? '/';
$requestPath = parse_url($requestUri, PHP_URL_PATH);
$requestPath = is_string($requestPath) ? rawurldecode($requestPath) : '/';

$isRoute = static function (string $path, string $prefix): bool {
    return $path === $prefix || str_starts_with($path, $prefix.'/');
};

$backendPaths = ['/api', '/sanctum', '/up', '/keamanan/keluar-sesi'];
foreach ($backendPaths as $backendPath) {
    if ($isRoute($requestPath, $backendPath)) {
        $backendPublic = __DIR__.'/backend/public';
        chdir($backendPublic);
        $_SERVER['SCRIPT_NAME'] = '/index.php';
        $_SERVER['PHP_SELF'] = '/index.php';
        $_SERVER['SCRIPT_FILENAME'] = $backendPublic.'/index.php';

        require $backendPublic.'/index.php';
        exit;
    }
}

$resolveFile = static function (string $baseDirectory, string $relativePath): ?string {
    $base = realpath($baseDirectory);
    if ($base === false) {
        return null;
    }

    $file = realpath($base.DIRECTORY_SEPARATOR.ltrim($relativePath, '/'));
    if (
        $file === false
        || !is_file($file)
        || !str_starts_with($file, $base.DIRECTORY_SEPARATOR)
    ) {
        return null;
    }

    return $file;
};

$serveFile = static function (string $file, string $cacheControl): void {
    $mimeType = (new finfo(FILEINFO_MIME_TYPE))->file($file);
    if (is_string($mimeType)) {
        header('Content-Type: '.$mimeType);
    }
    header('Content-Length: '.(string) filesize($file));
    header('Cache-Control: '.$cacheControl);

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
        readfile($file);
    }
};

if ($isRoute($requestPath, '/storage')) {
    $storagePath = substr($requestPath, strlen('/storage'));
    $storageFile = $resolveFile(__DIR__.'/backend/storage/app/public', $storagePath);
    if ($storageFile === null) {
        http_response_code(404);
        exit;
    }

    $serveFile($storageFile, 'public, max-age=3600');
    exit;
}

$assetPath = ltrim($requestPath, '/');
$assetFile = $resolveFile(__DIR__.'/frontend/dist', $assetPath);
if ($assetFile !== null) {
    $cacheControl = str_starts_with($requestPath, '/assets/')
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600';
    $serveFile($assetFile, $cacheControl);
    exit;
}

$indexFile = __DIR__.'/frontend/dist/index.html';
if (!is_file($indexFile)) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Frontend build not found. Run npm run build in frontend/.';
    exit;
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
    readfile($indexFile);
}
