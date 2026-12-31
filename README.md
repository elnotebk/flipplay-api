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
git clone <url-repo> flipplay-api
cd flipplay-api
composer install
cp .env.example .env          # sesuaikan DB_DATABASE, DB_USERNAME, DB_PASSWORD
php artisan key:generate
php artisan jwt:secret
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

## Fitur frontend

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
