# Hosting — deploy satu domain

Root `index.php` menyatukan React/Vite dan Laravel pada satu domain. Request
`/api/*`, `/sanctum/*`, `/up`, dan tautan keamanan email diteruskan ke Laravel;
asset serta halaman lain dilayani dari `frontend/dist/`.

## Instalasi pertama

Siapkan domain HTTPS, document root ke root repository, PHP 8.3+, Composer 2,
database MySQL, dan SMTP. Dari folder document root yang kosong:

```sh
git clone <URL-REPOSITORY> .
bash deploy.sh
```

Skrip akan meminta domain, kredensial database, dan SMTP hanya saat
`backend/.env` belum ada. Konfigurasi frontend otomatis memakai `/api/v1`;
tidak perlu `.env` root atau perubahan URL backend/frontend. Skrip lalu
memasang dependency, membuat `APP_KEY`, menjalankan migrasi, membuat akun awal,
build frontend, dan meng-cache konfigurasi.

Jika hosting tidak menyediakan Node.js 20.19+ atau 22.12+, build `frontend/`
di mesin lain, unggah `frontend/dist/`, lalu jalankan:

```sh
bash deploy.sh --skip-build
```

Seeder meminta email dan password pimpinan serta bendahara. Username pimpinan
ditetapkan `noviefendi`; username bendahara default `bendahara`. Password
dimasukkan tersembunyi, minimal 12 karakter, dan kedua email harus bisa
menerima tautan/kode verifikasi. Seeder tidak menambahkan data dummy dan tidak
mengubah akun jika database sudah berisi pengguna.

## Pembaruan

```sh
git pull --ff-only
bash deploy.sh
```

Skrip mempertahankan `backend/.env` dan `APP_KEY`, menjalankan migrasi
non-destruktif, dan build ulang frontend. Jangan jalankan `migrate:fresh` pada
produksi. Same-origin tidak memerlukan CORS khusus. Apache harus mengizinkan
`.htaccess` dan `mod_rewrite`; uji URL source/backend tidak dapat diakses
sebelum domain dibuka untuk pengguna.

Queue memakai database. Tambahkan cron worker dari [CPANEL.md](CPANEL.md), dan
simpan backup database, `backend/.env`, serta upload di luar document root.
