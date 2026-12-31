# FlipPlay

FlipPlay adalah aplikasi katalog anime, manga, drama, dan light novel yang dikelompokkan berdasarkan *aura*
(High Energy, Melancholy, Binge Mode). Pengguna bisa melihat katalog dan menyimpan koleksi pribadi,
sedangkan creator mengelola konten (tambah, ubah, hapus, upload cover) lewat Creator Studio.

Project ini terdiri dari:

- **Backend**: REST API Laravel 12 dengan autentikasi JWT dan role (`user`, `creator`).
- **Frontend**: HTML, CSS, dan JavaScript murni (tanpa framework/bundler) di folder [`frontend/`](frontend/).

## Teknologi

| Bagian | Teknologi |
|---|---|
| Backend | PHP 8.2, Laravel 12, MySQL 8, `tymon/jwt-auth` |
| Frontend | HTML, CSS, JavaScript (ES Modules, `fetch`, `FormData`, `localStorage`) |
| Tools | Laragon, Composer, Postman |

## Akun demo

Dibuat oleh `php artisan db:seed`:

| Role | Email | Password |
|---|---|---|
| user | `nisa@example.com` | `password123` |
| creator | `creator@flipplay.test` | `password123` |

Akun yang dibuat lewat halaman register selalu mendapat role `user`.

## Instalasi backend

Prasyarat: PHP 8.2+, Composer, MySQL (Laragon sudah menyediakan semuanya).

```bash
git clone https://github.com/elnotebk/flipplay-api.git flipplay-api
cd flipplay-api
composer install
cp .env.example .env          # sesuaikan DB_DATABASE, DB_USERNAME, DB_PASSWORD
php artisan key:generate
php artisan jwt:secret --force  # --force: langsung mengisi JWT_SECRET tanpa konfirmasi
# buat database "flipplay" di MySQL terlebih dahulu
php artisan migrate --seed
php artisan storage:link      # agar file cover bisa diakses lewat /storage/...
```

## Menjalankan

Jalankan backend dan frontend di dua terminal berbeda.

```bash
# Terminal 1 - backend (http://127.0.0.1:8000)
php artisan serve

# Terminal 2 - frontend (http://127.0.0.1:5500)
php -S 127.0.0.1:5500 -t frontend
```

Frontend juga bisa dibuka dengan ekstensi **Live Server** di VS Code (klik kanan `frontend/index.html` > *Open with Live Server*).
Jika Live Server membuka folder root project, alamatnya menjadi `http://127.0.0.1:5500/frontend/index.html`, dan itu tetap berfungsi.

Buka `http://127.0.0.1:5500` di browser.

### Konfigurasi base URL dan CORS

- Base URL API frontend hanya ditulis di satu tempat: [`frontend/js/config.js`](frontend/js/config.js) (`API_BASE_URL`).
- Origin frontend yang diizinkan backend diatur lewat `FRONTEND_URLS` di `.env` (dipisah koma), dibaca oleh
  [`config/cors.php`](config/cors.php). Default-nya sudah mencakup port 5500 (Live Server / `php -S`) dan 5173 (Vite).
  Setelah mengubah `.env`, jalankan `php artisan config:clear`.

## Daftar fitur dan cara penggunaan

Pastikan backend dan frontend sudah berjalan (lihat [Menjalankan](#menjalankan)), lalu buka `http://127.0.0.1:5500`.

| No | Fitur | Akses | Cara penggunaan |
|---|---|---|---|
| 1 | Melihat katalog | Semua | Buka halaman **Katalog**. Konten terbaru tampil paling atas, 10 konten per halaman. Pindah halaman dengan **Sebelumnya** / **Berikutnya**. |
| 2 | Mencari dan memfilter konten | Semua | Isi kolom **Cari judul...** dan/atau pilih aura, lalu klik **Cari**. Kosongkan keduanya dan klik **Cari** untuk menampilkan semua konten lagi. |
| 3 | Registrasi | Semua | Klik **Daftar**, isi nama, email, dan password (minimal 8 karakter). Setelah berhasil, kamu diarahkan ke halaman login. |
| 4 | Login | Semua | Klik **Login**, masukkan email dan password. Nama dan role tampil di navbar setelah berhasil. |
| 5 | Koleksi pribadi | user, creator | Setelah login, klik **+ Koleksi** pada kartu konten. Hasilnya tampil di bagian **Koleksi Saya** di bawah katalog. Klik **Hapus** untuk mengeluarkannya. |
| 6 | Menambah konten dan upload cover | creator | Buka **Creator Studio**, isi form **Tambah Konten**, pilih file cover bila ada (jpg, png, atau webp, maksimal 2 MB), lalu klik **Simpan**. |
| 7 | Mengelola publikasi (draft / published) | creator | Konten baru otomatis berstatus **Draft**. Di Creator Studio, klik **Publikasikan** agar tampil di katalog, atau **Jadikan draft** untuk menariknya kembali. |
| 8 | Mengubah konten | creator | Di Creator Studio, klik **Edit** pada konten, ubah isian, lalu klik **Simpan perubahan**. Jika cover tidak diisi, cover lama dipertahankan. Klik **Batal edit** untuk membatalkan. |
| 9 | Menghapus konten | creator | Di Creator Studio, klik **Hapus** pada konten, lalu setujui konfirmasi. File cover ikut terhapus. |
| 10 | Logout | user, creator | Klik **Logout** di navbar. Token langsung tidak berlaku lagi di server. |

## Fitur UAP: pengelolaan publikasi konten

Creator menentukan kapan konten tersedia di katalog lewat status publikasi.

- Status hanya `draft` atau `published`, disimpan di kolom `status` pada tabel `media`.
- Konten baru selalu `draft`. Nilai ini ditentukan backend, `status` dari form tambah/ubah konten diabaikan.
- Konten `draft` tetap tersimpan dan bisa dikelola di Creator Studio, tetapi tidak muncul di `GET /api/media`, dan `GET /api/media/{id}` membalas 404.
- Konten `draft` juga tidak bisa ditambahkan ke koleksi dan tidak tampil di koleksi pengguna.
- Status diubah lewat `PATCH /api/studio/media/{id}/status`, khusus role `creator`.

Setelah mengambil versi ini, jalankan `php artisan migrate`. Konten yang sudah ada sebelumnya otomatis menjadi `published`.

Bagian yang belum selesai: tidak ada. Penjadwalan publikasi otomatis berdasarkan tanggal tidak termasuk dalam fitur ini.

## Halaman frontend

| Halaman | Fitur |
|---|---|
| `index.html` | Katalog dari `GET /api/media` (loading state, pencarian, filter aura, paginasi), cover dari `cover_url`, koleksi pribadi untuk user yang login |
| `register.html` | Registrasi, error validasi per field |
| `login.html` | Login, menyimpan token JWT + role ke `localStorage`, pesan jika sesi berakhir |
| `studio.html` | Creator Studio: route guard (hanya creator), tambah konten + upload cover dengan `FormData`, edit (`POST` + `_method=PATCH`), hapus dengan konfirmasi |

Penanganan error:

- Semua request lewat satu fungsi `apiFetch` ([`frontend/js/api.js`](frontend/js/api.js)) yang melampirkan token, mengecek `response.ok`, dan melempar error berisi `status`.
- **401** di luar login berarti token tidak valid: token dihapus dan pengguna dikembalikan ke halaman login dengan pesan "Sesi kamu telah berakhir".
- **403** ditampilkan sebagai pesan "Akses ditolak", halaman tidak crash.
- **422** ditampilkan per field di bawah input.
- Tombol submit dinonaktifkan selama request berjalan.
- Teks dari API di-escape sebelum dimasukkan ke HTML untuk mencegah XSS.

Menu Creator Studio yang disembunyikan untuk role `user` hanyalah kosmetik. Proteksi sebenarnya ada di backend (middleware `role:creator`).

## Dokumentasi API

- Daftar endpoint lengkap (method, endpoint, auth, role, deskripsi): [`docs/API.md`](docs/API.md)
- Postman Collection: [`docs/FlipPlay.postman_collection.json`](docs/FlipPlay.postman_collection.json)

Cara memakai collection: Import di Postman, jalankan **Auth > Login Creator** atau **Login User**. Token otomatis
tersimpan ke variabel collection `token`, dan request lain memakainya.

## Struktur folder

```
flipplay-api/
├── app/
│   ├── Http/Controllers/     AuthController, MediaController, UserController
│   ├── Http/Middleware/      RoleMiddleware (role:creator)
│   ├── Http/Requests/        Validasi (Login, Register, StoreMedia)
│   ├── Http/Resources/       MediaResource (cover_url), UserResource
│   └── Models/               User (JWTSubject), Media
├── config/cors.php           Origin frontend dari FRONTEND_URLS
├── database/
│   ├── migrations/
│   └── seeders/              DatabaseSeeder (media + user), CreatorSeeder
├── docs/
│   ├── API.md                Dokumentasi endpoint
│   └── FlipPlay.postman_collection.json
├── frontend/
│   ├── index.html            Katalog + koleksi
│   ├── login.html
│   ├── register.html
│   ├── studio.html           Creator Studio
│   ├── css/style.css
│   └── js/
│       ├── config.js         API_BASE_URL (konfigurasi terpusat)
│       ├── api.js            apiFetch, sesi, handleExpiredSession
│       ├── ui.js             navbar per role, logout, error per field, helper tampilan
│       ├── home.js, login.js, register.js, studio.js
├── routes/api.php            Route public, protected (auth:api), studio (role:creator)
└── storage/app/public/covers File cover hasil upload
```

## Deploy (ringkas)

1. Backend (mis. Railway): set `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY` dan `JWT_SECRET` baru, kredensial DB,
   `FRONTEND_URLS=https://<domain-frontend>`, `LOG_CHANNEL=stderr`. Lalu jalankan `php artisan migrate --force` dan
   `php artisan storage:link`, serta pasang volume di `/app/storage/app/public`.
2. Frontend (mis. Vercel, preset *Other*, root directory `frontend`): ubah `API_BASE_URL` di `frontend/js/config.js` ke domain backend.
