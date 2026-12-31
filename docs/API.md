# Dokumentasi Endpoint API FlipPlay

Base URL lokal: `http://127.0.0.1:8000/api`

Semua request sebaiknya mengirim header `Accept: application/json`.
Endpoint dengan kolom **Auth = Ya** wajib mengirim `Authorization: Bearer <token>` (token dari `POST /auth/login`).

## Ringkasan

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| POST | `/api/auth/register` | Tidak | – | Mendaftarkan akun baru (role otomatis `user`) |
| POST | `/api/auth/login` | Tidak | – | Login, mengembalikan token JWT dan data user (termasuk `role`) |
| GET | `/api/auth/me` | Ya (Bearer) | user, creator | Profil pengguna yang sedang login |
| POST | `/api/auth/logout` | Ya (Bearer) | user, creator | Logout, token dimasukkan blacklist |
| GET | `/api/media` | Tidak | – | Katalog media berstatus `published` (paginasi 10, terbaru dulu). Query: `page`, `title`, `aura` |
| GET | `/api/media/{id}` | Tidak | – | Detail satu media `published` (draft menghasilkan 404) |
| GET | `/api/users/{id}/collection` | Ya (Bearer) | user, creator | Koleksi media milik user |
| POST | `/api/users/{id}/collection` | Ya (Bearer) | user, creator (hanya milik sendiri) | Menambah media ke koleksi. Body: `media_id` |
| DELETE | `/api/users/{id}/collection/{media_id}` | Ya (Bearer) | user, creator (hanya milik sendiri) | Menghapus media dari koleksi |
| GET | `/api/studio/media` | Ya (Bearer) | creator | Daftar semua media, draft dan published (paginasi) |
| POST | `/api/studio/media` | Ya (Bearer) | creator | Menambah media + upload cover (`multipart/form-data`). Status awal selalu `draft` |
| GET | `/api/studio/media/{id}` | Ya (Bearer) | creator | Detail media |
| PATCH | `/api/studio/media/{id}` | Ya (Bearer) | creator | Mengubah media. Dengan file: kirim `POST` + field `_method=PATCH` |
| PATCH | `/api/studio/media/{id}/status` | Ya (Bearer) | creator | Mengubah status publikasi. Body: `status` (`draft` atau `published`) |
| DELETE | `/api/studio/media/{id}` | Ya (Bearer) | creator | Menghapus media beserta file cover |
| GET | `/api/studio/users` | Ya (Bearer) | creator | Daftar pengguna (paginasi) |

## Kode status

| Status | Arti |
|---|---|
| 200 / 201 | Berhasil / data berhasil dibuat |
| 401 | Token tidak ada, salah, kedaluwarsa, atau sudah logout (`{"message":"Unauthenticated."}`). Pada `/auth/login` berarti email/password salah |
| 403 | Role tidak berhak (`Forbidden: role tidak memiliki akses`) atau mengubah koleksi user lain |
| 404 | Data tidak ditemukan |
| 409 | Media sudah ada di koleksi |
| 422 | Validasi gagal, detail per field ada di `errors` |

## Detail

### POST `/api/auth/register`

Body JSON:

```json
{ "name": "Nisa", "email": "nisa2@example.com", "password": "password123" }
```

Response `201`:

```json
{ "message": "User registered successfully", "user": { "id": 3, "name": "Nisa", "email": "nisa2@example.com", "role": "user" } }
```

Field `role` tidak dibaca dari request: akun baru selalu `user`.

### POST `/api/auth/login`

Body JSON: `{ "email": "creator@flipplay.test", "password": "password123" }`

Response `200` (tidak dibungkus `data`):

```json
{
  "message": "Login successfully",
  "user": { "id": 2, "name": "FlipPlay Creator", "email": "creator@flipplay.test", "role": "creator" },
  "token": "eyJ0eXAiOiJKV1Qi...",
  "token_type": "bearer",
  "expires_in": 3600
}
```

### GET `/api/media`

Query opsional: `page`, `title` (pencarian sebagian judul), `aura` (`High Energy` | `Melancholy` | `Binge Mode`).

Response `200`:

```json
{
  "data": [
    {
      "id": 1, "title": "Frieren: Beyond Journey's End", "type": "anime", "genre": "Fantasy",
      "year": 2023, "aura": "Melancholy", "rating": 9.3,
      "cover_path": "covers/abc.png",
      "cover_url": "http://127.0.0.1:8000/storage/covers/abc.png",
      "users": []
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": { "current_page": 1, "last_page": 1, "per_page": 10, "total": 8 }
}
```

### POST `/api/studio/media` (creator)

`multipart/form-data`:

| Field | Aturan |
|---|---|
| `title` | wajib, string, maks 255, unik |
| `type` | wajib: `anime`, `manga`, `drama`, `light_novel` |
| `genre` | wajib, string, maks 100 |
| `year` | wajib, integer 1900–2100 |
| `aura` | wajib: `High Energy`, `Melancholy`, `Binge Mode` |
| `rating` | opsional, angka 0–10 |
| `cover` | opsional, gambar jpg/jpeg/png/webp, maks 2 MB |

Response `201`: `{ "data": { ...media, "cover_url": "http://127.0.0.1:8000/storage/covers/xxx.png" } }`

Response `422`:

```json
{
  "message": "Judul media wajib diisi (and 1 more error)",
  "errors": { "title": ["Judul media wajib diisi"], "type": ["Jenis media wajib dipilih"] }
}
```

### PATCH `/api/studio/media/{id}` (creator)

Semua field bersifat opsional (`sometimes`). PHP tidak mem-parsing `multipart/form-data` untuk method PATCH,
jadi jika mengirim file cover gunakan **method spoofing**:

```
POST /api/studio/media/5
Content-Type: multipart/form-data

_method=PATCH
genre=Fantasy
cover=<file>
```

Jika `cover` tidak dikirim, cover lama dipertahankan. Jika dikirim, cover lama dihapus dari storage.

### PATCH `/api/studio/media/{id}/status` (creator)

Body JSON: `{ "status": "published" }` atau `{ "status": "draft" }`.

Response `200`: `{ "data": { ...media, "status": "published" } }`. Nilai lain menghasilkan `422`, role `user` menghasilkan `403`.

Field `status` yang dikirim ke endpoint tambah/ubah media diabaikan: status hanya bisa diubah lewat endpoint ini.

### DELETE `/api/studio/media/{id}` (creator)

Response `200`: `{ "message": "Media berhasil dihapus" }`

### POST `/api/users/{id}/collection`

Body JSON: `{ "media_id": 3 }`. Response `201` jika berhasil, `409` jika sudah ada, `403` jika `{id}` bukan user yang login.
