#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
ENV_FILE="$BACKEND_DIR/.env"
BUILD_FRONTEND=true

if [[ "${1:-}" == '--skip-build' ]]; then
    BUILD_FRONTEND=false
elif [[ -n "${1:-}" ]]; then
    printf 'Usage: bash deploy.sh [--skip-build]\n' >&2
    exit 2
fi

fail() {
    printf 'ERROR: %s\n' "$*" >&2
    exit 1
}

prompt_value() {
    local prompt="$1"
    local default="${2:-}"
    local value

    if [[ -n "$default" ]]; then
        read -r -p "$prompt [$default]: " value
        printf '%s' "${value:-$default}"
    else
        read -r -p "$prompt: " value
        [[ -n "$value" ]] || fail "$prompt wajib diisi."
        printf '%s' "$value"
    fi
}

prompt_secret() {
    local prompt="$1"
    local value
    read -r -s -p "$prompt: " value
    printf '\n' >&2
    [[ -n "$value" ]] || fail "$prompt wajib diisi."
    printf '%s' "$value"
}

check_requirements() {
    command -v php >/dev/null 2>&1 || fail 'PHP CLI tidak ditemukan.'
    command -v composer >/dev/null 2>&1 || fail 'Composer tidak ditemukan.'
    php -r 'exit(PHP_VERSION_ID >= 80300 ? 0 : 1);' || fail 'Laravel membutuhkan PHP 8.3 atau lebih baru.'
    if [[ "$BUILD_FRONTEND" == true ]]; then
        command -v node >/dev/null 2>&1 || fail 'Node.js tidak ditemukan; build di mesin lain lalu jalankan deploy.sh --skip-build.'
        command -v npm >/dev/null 2>&1 || fail 'npm tidak ditemukan; build di mesin lain lalu jalankan deploy.sh --skip-build.'
        node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit((major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major > 22 ? 0 : 1)' \
            || fail 'Build Vite membutuhkan Node 20.19+ atau 22.12+.'
    elif [[ ! -f "$FRONTEND_DIR/dist/index.html" ]]; then
        fail 'frontend/dist/index.html tidak ditemukan untuk --skip-build.'
    fi
}

configure_environment() {
    [[ -t 0 ]] || fail 'Setup pertama harus dijalankan dari terminal interaktif.'

    printf '%s\n' 'Konfigurasi pertama kali. Nilai ini disimpan hanya di backend/.env.'
    local app_url db_host db_port db_name db_user db_password
    local mail_scheme mail_host mail_port mail_user mail_password mail_from mail_name

    app_url="$(prompt_value 'Domain aplikasi (contoh https://sekolah.sch.id)')"
    [[ "$app_url" =~ ^https://[A-Za-z0-9.-]+(:[0-9]+)?$ ]] \
        || fail 'Domain harus berupa URL HTTPS tanpa path atau slash di akhir.'

    db_host="$(prompt_value 'Host database' 'localhost')"
    db_port="$(prompt_value 'Port database' '3306')"
    db_name="$(prompt_value 'Nama database')"
    db_user="$(prompt_value 'Username database')"
    db_password="$(prompt_secret 'Password database')"
    [[ "$db_port" =~ ^[0-9]+$ ]] && ((10#$db_port > 0 && 10#$db_port <= 65535)) \
        || fail 'Port database harus berupa angka antara 1 dan 65535.'

    mail_scheme="$(prompt_value 'Skema SMTP (smtp untuk port 587, smtps untuk 465)' 'smtp')"
    [[ "$mail_scheme" == 'smtp' || "$mail_scheme" == 'smtps' ]] \
        || fail 'Skema SMTP harus smtp atau smtps.'
    mail_host="$(prompt_value 'Host SMTP')"
    mail_port="$(prompt_value 'Port SMTP' "$([[ "$mail_scheme" == 'smtps' ]] && printf 465 || printf 587)")"
    mail_user="$(prompt_value 'Username SMTP')"
    mail_password="$(prompt_secret 'Password SMTP')"
    mail_from="$(prompt_value 'Alamat email pengirim')"
    mail_name="$(prompt_value 'Nama pengirim' 'Portal Keuangan Sekolah')"
    [[ "$mail_port" =~ ^[0-9]+$ ]] && ((10#$mail_port > 0 && 10#$mail_port <= 65535)) \
        || fail 'Port SMTP harus berupa angka antara 1 dan 65535.'
    php -r 'exit(filter_var($argv[1], FILTER_VALIDATE_EMAIL) ? 0 : 1);' "$mail_from" \
        || fail 'Alamat email pengirim tidak valid.'

    umask 077
    printf '%s\n' \
        "$app_url" "$db_host" "$db_port" "$db_name" "$db_user" "$db_password" \
        "$mail_scheme" "$mail_host" "$mail_port" "$mail_user" "$mail_password" "$mail_from" "$mail_name" \
        | php -r '
            $keys = [
                "APP_URL", "DB_HOST", "DB_PORT", "DB_DATABASE", "DB_USERNAME", "DB_PASSWORD",
                "MAIL_SCHEME", "MAIL_HOST", "MAIL_PORT", "MAIL_USERNAME", "MAIL_PASSWORD",
                "MAIL_FROM_ADDRESS", "MAIL_FROM_NAME",
            ];
            $values = [];
            foreach ($keys as $key) {
                $value = fgets(STDIN);
                if ($value === false) {
                    fwrite(STDERR, "Tidak semua nilai konfigurasi diterima.\n");
                    exit(1);
                }
                $values[$key] = rtrim($value, "\r\n");
            }

            $quoted = static function (string $value): string {
                return "\"" . str_replace(["\\", "\"", "$"], ["\\\\", "\\\"", "\\$"], $value) . "\"";
            };
            $lines = [
                "APP_NAME=" . $quoted("Portal Keuangan Sekolah"),
                "APP_ENV=production",
                "APP_KEY=",
                "APP_DEBUG=false",
                "APP_URL=" . $quoted($values["APP_URL"]),
                "FRONTEND_URL=" . $quoted($values["APP_URL"]),
                "APP_LOCALE=id",
                "APP_FALLBACK_LOCALE=id",
                "LOG_CHANNEL=stack",
                "LOG_STACK=single",
                "LOG_LEVEL=warning",
                "DB_CONNECTION=mysql",
                "DB_HOST=" . $quoted($values["DB_HOST"]),
                "DB_PORT=" . $quoted($values["DB_PORT"]),
                "DB_DATABASE=" . $quoted($values["DB_DATABASE"]),
                "DB_USERNAME=" . $quoted($values["DB_USERNAME"]),
                "DB_PASSWORD=" . $quoted($values["DB_PASSWORD"]),
                "MAIL_MAILER=smtp",
                "MAIL_SCHEME=" . $quoted($values["MAIL_SCHEME"]),
                "MAIL_HOST=" . $quoted($values["MAIL_HOST"]),
                "MAIL_PORT=" . $quoted($values["MAIL_PORT"]),
                "MAIL_USERNAME=" . $quoted($values["MAIL_USERNAME"]),
                "MAIL_PASSWORD=" . $quoted($values["MAIL_PASSWORD"]),
                "MAIL_TIMEOUT_SECONDS=10",
                "MAIL_FROM_ADDRESS=" . $quoted($values["MAIL_FROM_ADDRESS"]),
                "MAIL_FROM_NAME=" . $quoted($values["MAIL_FROM_NAME"]),
                "EMAIL_VERIFICATION_EXPOSE_CODE=false",
                "SESSION_DRIVER=database",
                "SESSION_LIFETIME=120",
                "SESSION_ENCRYPT=true",
                "SESSION_PATH=/",
                "SESSION_DOMAIN=null",
                "CACHE_STORE=database",
                "QUEUE_CONNECTION=database",
                "FILESYSTEM_DISK=local",
            ];
            if (file_put_contents($argv[1], implode(PHP_EOL, $lines) . PHP_EOL, LOCK_EX) === false) {
                fwrite(STDERR, "Tidak dapat menulis backend/.env.\n");
                exit(1);
            }
            chmod($argv[1], 0600);
        ' "$ENV_FILE"

    [[ -f "$ENV_FILE" ]] || fail 'Gagal menulis backend/.env.'
}

check_requirements
cd "$ROOT_DIR"

if [[ ! -f "$ENV_FILE" ]]; then
    configure_environment
else
    printf '%s\n' 'Memakai backend/.env yang sudah ada; file tersebut tidak diubah.'
fi

chmod 600 "$ENV_FILE"
grep -qx 'APP_ENV=production' "$ENV_FILE" || fail 'APP_ENV harus production di backend/.env.'
grep -qx 'APP_DEBUG=false' "$ENV_FILE" || fail 'APP_DEBUG harus false di backend/.env.'

printf '\n%s\n' '==> Memasang dependency Laravel'
(
    cd "$BACKEND_DIR"
    composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction
)

php -r '
    require $argv[1] . "/vendor/autoload.php";
    $values = Dotenv\Dotenv::parse(file_get_contents($argv[2]));
    $url = parse_url($values["APP_URL"] ?? "");
    if (
        empty($url["scheme"])
        || $url["scheme"] !== "https"
        || empty($url["host"])
        || !empty($url["path"])
        || ($values["APP_URL"] ?? null) !== ($values["FRONTEND_URL"] ?? null)
    ) {
        fwrite(STDERR, "APP_URL dan FRONTEND_URL harus sama dan berupa origin HTTPS tanpa path.\n");
        exit(1);
    }
    if (($values["MAIL_MAILER"] ?? null) !== "smtp") {
        fwrite(STDERR, "MAIL_MAILER harus smtp agar verifikasi email dapat dikirim.\n");
        exit(1);
    }
    if (($values["EMAIL_VERIFICATION_EXPOSE_CODE"] ?? null) !== "false") {
        fwrite(STDERR, "EMAIL_VERIFICATION_EXPOSE_CODE harus false.\n");
        exit(1);
    }
' "$BACKEND_DIR" "$ENV_FILE"

if ! grep -Eq '^APP_KEY=base64:.+' "$ENV_FILE"; then
    printf '\n%s\n' '==> Membuat APP_KEY'
    (cd "$BACKEND_DIR" && php artisan key:generate --force)
fi

if [[ "$BUILD_FRONTEND" == true ]]; then
    printf '\n%s\n' '==> Build frontend'
    (
        cd "$FRONTEND_DIR"
        npm ci
        VITE_API_URL=/api/v1 npm run build
    )
else
    printf '\n%s\n' '==> Memakai frontend/dist yang sudah disiapkan'
fi

printf '\n%s\n' '==> Migrasi database dan seeder akun awal'
(
    cd "$BACKEND_DIR"
    chmod -R u+rwX storage bootstrap/cache
    php artisan config:clear
    php artisan migrate --force
    php artisan optimize:clear
    php artisan db:seed --force
    php artisan config:cache
    php artisan view:cache
)

[[ -f "$FRONTEND_DIR/dist/index.html" ]] || fail 'Build frontend tidak menghasilkan frontend/dist/index.html.'

printf '\n%s\n' \
    'Deploy selesai.' \
    'Pastikan document root domain menunjuk ke root repository dan Apache mengaktifkan mod_rewrite.' \
    'Tambahkan cron worker: * * * * * cd /PATH/KE/REPOSITORY/backend && php artisan queue:work --stop-when-empty --tries=1' \
    'Simpan backup database dan backend/.env di luar document root.'
