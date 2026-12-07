# Deploy satu domain di Hostinger/cPanel

Deployment memakai `index.php` di root repository sebagai dispatcher. Domain
harus menunjuk ke folder yang berisi `index.php`, `.htaccess`, `backend/`, dan
`frontend/`. Apache harus mendukung `mod_rewrite` serta mengizinkan aturan
`.htaccess`.

## Persiapan hosting

Sebelum clone, siapkan:

- PHP CLI dan PHP website versi 8.3 atau lebih baru, dengan ekstensi Laravel
  termasuk `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `xml`, dan `ctype`.
- Composer 2 dan Git melalui SSH/Terminal.
- Node.js 20.19+ atau 22.12+ dan npm untuk build di hosting. Tanpa Node, build
  `frontend/dist/` di mesin lain lalu unggah ke repository di server.
- Database MySQL dan user khusus yang sudah dibuat di panel hosting, dengan
  izin ke database tersebut.
- Domain HTTPS aktif dan kredensial SMTP yang dapat mengirim email verifikasi.
- Document root domain diarahkan ke root repository. Pastikan proteksi root
  `.htaccess` aktif; jangan gunakan konfigurasi ini bila provider mengabaikan
  `.htaccess`.

> Menjadikan root repository sebagai document root bergantung pada aturan
> Apache untuk menolak akses ke source. Uji URL sensitif di bawah sebelum
> membuka aplikasi untuk pengguna.

## Instalasi pertama

Clone repository langsung ke folder yang menjadi document root domain, lalu
jalankan dari root repository:

```bash
git clone <URL-REPOSITORY> .
bash deploy.sh
```

`deploy.sh` meminta domain HTTPS, kredensial database, dan SMTP hanya saat
`backend/.env` belum ada. Rahasia disimpan di `backend/.env` dengan izin file
terbatas; file itu tidak ditimpa pada deploy berikutnya. Tidak ada `.env` root
dan frontend tidak perlu konfigurasi API terpisah.

Skrip memasang dependency backend, membuat `APP_KEY` bila belum ada, membangun
frontend, menjalankan migrasi, membuat dua akun awal secara interaktif, lalu
membangun cache konfigurasi. Buat database dan user terlebih dahulu dari panel;
skrip tidak dapat membuat resource hosting tersebut.

Seeder meminta nama, email aktif, dan password pimpinan serta bendahara.
Username pimpinan adalah `noviefendi`; username bendahara default `bendahara`
dan dapat diubah saat prompt. Password tidak ditampilkan dan wajib minimal 12
karakter. Kedua akun harus memverifikasi email saat login pertama. Seeder hanya
membuat akun pada database kosong dan tidak mengubah akun saat dijalankan lagi.

Untuk deploy selanjutnya:

```bash
git pull --ff-only
bash deploy.sh
```

Jangan menghapus atau mengganti `backend/.env` ketika memperbarui source:
`APP_KEY` harus tetap sama agar data terenkripsi lama dapat dibaca.

## Verifikasi

```bash
curl -i https://domain-anda.sch.id/up
curl -i https://domain-anda.sch.id/api/v1/public/sekolah-profile
curl -I https://domain-anda.sch.id/
curl -i https://domain-anda.sch.id/backend/.env
curl -i https://domain-anda.sch.id/frontend/src/main.tsx
```

Tiga request pertama harus merespons normal. Dua URL terakhir harus ditolak,
tidak boleh menampilkan isi file. `/storage/...` dilayani dispatcher langsung
dari `backend/storage/app/public`; `storage:link` tidak diperlukan untuk jalur
tersebut.

## Operasional

Queue memakai database. Tambahkan cron job sekali di panel hosting agar email
peringatan login terkirim:

```cron
* * * * * cd /PATH/KE/REPOSITORY/backend && php artisan queue:work --stop-when-empty --tries=1
```

Pastikan direktori `backend/storage` dan `backend/bootstrap/cache` dapat
ditulis oleh PHP. Simpan backup database, `backend/.env`, dan file upload di
luar document root. Jangan jalankan `migrate:fresh` pada database produksi.
