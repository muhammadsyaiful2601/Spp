# Portal Keuangan Sekolah

Sistem manajemen pembayaran SPP dan biaya non-SPP untuk sekolah. Dibangun dengan
Laravel 13 (backend PHP) dan React (frontend).

---

## Daftar Isi

1. [Struktur Repositori](#struktur-repositori)
2. [Persyaratan](#persyaratan)
3. [Instalasi Backend](#instalasi-backend)
4. [Instalasi Frontend](#instalasi-frontend)
5. [Konfigurasi Environment](#konfigurasi-environment)
6. [Migrasi Database & Seeding](#migrasi-database--seeding)
7. [Menjalankan Server Pengembangan](#menjalankan-server-pengembangan)
8. [Antrian (Queue) untuk Email](#antrian-queue-untuk-email)
9. [Optimasi Produksi](#optimasi-produksi)
10. [Perintah Artisan yang Berguna](#perintah-artisan-yang-berguna)
11. [Troubleshooting](#troubleshooting)

---

## Struktur Repositori

```
Spp/
├── backend/              # Laravel 13 API
│   ├── app/
│   ├── config/
│   ├── database/
│   ├── routes/
│   ├── tests/
│   └── .env.example
├── frontend/             # React SPA
│   ├── src/
│   └── .env.example
├── index.php             # Dispatcher domain tunggal
├── deploy.sh             # Setup dan deploy awal/berikutnya
├── README.md             # Panduan instalasi (file ini)
├── CPANEL.md             # Panduan deployment shared hosting
├── DEPLOY.md             # Panduan deployment produksi
└── .gitignore
```

---

## Persyaratan

### Backend (Laravel)

| Alat | Versi Minimum | Keterangan |
|------|--------------|------------|
| PHP | 8.3 | `bcmath`, `ctype`, `fileinfo`, `json`, `mbstring`, `openssl`, `pdo_mysql`, `tokenizer`, `xml` |
| Composer | 2.x | Manajer dependensi PHP |
| MySQL / MariaDB | 5.7 / 10.2+ | Database server |
| Git | 2.x | Version control |

### Frontend (React)

| Alat | Versi Minimum |
|------|--------------|
| Node.js | 20.19+ atau 22.12+ |
| npm / yarn | Terbaru |

---

## Instalasi lokal

Instal dependency backend dan siapkan environment lokal:

```bash
cd backend
composer install
cp .env.example .env
# Sesuaikan koneksi DB_* di backend/.env dan buat database lokal.
php artisan key:generate
php artisan migrate
php artisan db:seed
```

Seeder generik membuat satu akun pimpinan dan satu bendahara secara
interaktif; jangan gunakan email placeholder di server publik. Migrasi
menyiapkan tabel dan data referensi wajib, tanpa membuat akun. Untuk membangun
portal lokal:

```bash
cd ../frontend
npm ci
npm run build
```

Deployment satu-domain baru dapat disiapkan dari root repository dengan
`bash deploy.sh`. Skrip meminta nilai domain, database, dan SMTP hanya saat
`backend/.env` belum ada; skrip membangun frontend, menjalankan migrasi, membuat
dua akun awal, dan meng-cache konfigurasi. Rincian hosting ada di [CPANEL.md](CPANEL.md).

---

## Menjalankan Server Pengembangan

Backend:

```bash
cd backend
php artisan serve
```

Backend tersedia di `http://localhost:8000`.

Frontend:

```bash
cd frontend
npm run dev
```

---

## Antrian (Queue) untuk Email

Email peringatan masuk ("Bukan saya?") dikirim melalui antrian agar login
tidak tertahan oleh proses SMTP. Jalankan worker di background:

```bash
cd backend
php artisan queue:work --sleep=3 --tries=3 --max-time=3600
```

Di shared hosting (cPanel), lihat `CPANEL.md` untuk panduan cron job.

---

## Optimasi Produksi

Untuk server produksi, jalankan setelah konfigurasi selesai:

```bash
cd backend

php artisan config:cache
php artisan view:cache
```

Setelah `config:cache`, perubahan `.env` tidak
berlaku hingga cache dibersihkan:

```bash
php artisan config:clear
php artisan route:clear
php artisan view:clear
```

Tambahkan di `.env` produksi:

```ini
APP_DEBUG=false
LOG_STACK=single
CACHE_STORE=redis
QUEUE_CONNECTION=redis
```

---

## Perintah Artisan yang Berguna

| Perintah | Keterangan |
|----------|------------|
| `php artisan migrate` | Jalankan migrasi database |
| `php artisan db:seed` | Buat akun awal secara interaktif pada database kosong |
| `php artisan migrate:rollback` | Batalkan migrasi terakhir |
| `php artisan db:seed --class=DummyHistorySeeder` | Seed data dummy historis |
| `php artisan key:generate` | Generate APP_KEY |
| `php artisan config:cache` | Cache konfigurasi (produksi) |
| `php artisan route:cache` | Cache rute (produksi) |
| `php artisan config:clear` | Bersihkan cache konfigurasi |
| `php artisan route:clear` | Bersihkan cache rute |
| `php artisan queue:work` | Jalankan worker antrian |
| `php artisan test` | Jalankan test suite |
| `php artisan route:list` | Lihat semua route yang terdaftar |

---

## Troubleshooting

### "Target class [Database\Seeders\DummyHistorySeede] does not exist"

Nama kelas yang benar adalah `DummyHistorySeeder` (dengan huruf `r` di akhir):

```bash
php artisan db:seed --class=DummyHistorySeeder
```

### Email verifikasi tidak sampai

Secara default `MAIL_MAILER=log`, hanya menulis ke `storage/logs/laravel.log`.
Untuk email nyata, atur `MAIL_MAILER=smtp` dan isi konfigurasi SMTP di `.env`.

### Login gagal meski password benar

Pastikan akun `is_active = true`. Akun bendahara default nonaktif. Aktifkan
melalui halaman manajemen bendahara atau langsung via database.

### Query lambat pada laporan/dashboard

Migration `2026_11_18_000000_add_performance_indexes` menambahkan indeks pada
kolom yang sering difilter. Jalankan:

```bash
php artisan migrate
```

### Cache tidak terbarui setelah mengubah profil sekolah

Cache profil berlaku 1 jam dan di-invalidasi otomatis saat diubah. Jika masih
lama, jalankan:

```bash
php artisan cache:clear
```

---

## Lisensi

MIT
> - 3 akun bendahara (nonaktif secara default)

---

## Instalasi Frontend

```bash
cd frontend

# Install dependensi
npm install

# Build untuk produksi
npm run build

# Atau jalankan dev server
npm run dev
```

Pada produksi satu-domain, biarkan `VITE_API_URL` tidak diatur. Frontend
memakai `/api/v1` pada domain yang sama; `frontend/.env` hanya diperlukan bila
ingin menimpa URL tersebut. Jalankan `npm run build` setelah mengubah nilai
environment frontend.

---

## Konfigurasi Environment

Beberapa variabel penting di `backend/.env`:

| Variabel | Keterangan |
|----------|------------|
| `APP_URL` | URL publik aplikasi (origin domain tunggal saat deploy bersama) |
| `FRONTEND_URL` | URL frontend React SPA (biasanya sama dengan `APP_URL`) |
| `BCRYPT_ROUNDS` | Kost hashing kata sandi (default: 12) |
| `MAIL_MAILER` | `log` untuk dev, `smtp` untuk produksi |
| `QUEUE_CONNECTION` | `database` untuk dev, `redis` untuk produksi |
| `CACHE_STORE` | `database` untuk dev, `redis` untuk produksi |
| `EMAIL_VERIFICATION_EXPOSE_CODE` | **JANGAN** `true` di produksi |

Untuk deployment satu-domain, tidak ada `.env` di root. Laravel membaca
`backend/.env`, sedangkan frontend menggunakan `/api/v1` secara default.
Override opsional seperti `VITE_API_URL` atau `VITE_SESSION_IDLE_MINUTES`
diletakkan di `frontend/.env` dan dibaca saat `npm run build`.