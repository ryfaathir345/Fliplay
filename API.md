# Kontrak API FlipPlay

Base URL lokal: http://127.0.0.1:8000/api. Server production milik sendiri menggunakan HTTPS.

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| POST | /auth/register | Tidak | Publik | Registrasi nama, email, password; role selalu user |
| POST | /auth/login | Tidak | Publik | Mendapatkan JWT dan profile |
| GET | /auth/me | Bearer | user/creator | Profil dari token aktif |
| POST | /auth/logout | Bearer | user/creator | Invalidasi JWT |
| GET | /media | Tidak | Publik | Katalog, filter search/tipe, page/per_page |
| GET | /media/{id} | Tidak | Publik | Detail satu media |
| GET | /creator/media | Bearer | creator | Daftar media |
| GET | /creator/media/{id} | Bearer | creator | Detail media |
| POST | /creator/media | Bearer | creator | Tambah media + optional upload |
| PATCH | /creator/media/{id} | Bearer | creator | Update JSON; POST + _method=PATCH untuk multipart |
| DELETE | /creator/media/{id} | Bearer | creator | Hapus media dan cover |
| POST | /media | Bearer | creator | Alias penambahan |
| PATCH | /media/{id} | Bearer | creator | Alias edit |
| DELETE | /media/{id} | Bearer | creator | Alias hapus |

Header: Accept: application/json. Protected endpoint: Authorization: Bearer TOKEN. JSON request: Content-Type: application/json. FormData: biarkan browser mengatur Content-Type multipart beserta boundary.

## Auth

POST /auth/register:
```json
{"name":"Demo User","email":"demo@example.test","password":"ExamplePass123!"}
```
Response HTTP 201: message dan user (id, name, email, role=user). Backend tidak menerima role dari request.

POST /auth/login:
```json
{"email":"creator@flipplay.test","password":"PASSWORD_MILIKMU"}
```
Response 200: token dan user (id, name, email, role). Simpan JWT dan role, role hanya kontrol UX; middleware server tetap memeriksa kewenangan. POST /auth/logout menghapus validitas token melalui blacklist server; frontend menghapus token setelah respons berhasil atau 401.

## Media

Body multipart:
| Field | Tipe | Ketentuan |
|---|---|---|
| judul | text | Wajib, unik, maks 255 |
| tipe | text | Wajib: Anime, Manga, Drama |
| tahun | integer | Wajib, 1900–2100 |
| genre | text | Opsional, max 100 |
| rating | number | 0–10, opsional |
| status | text | Opsional, max 50 |
| episode | integer | Opsional, min 1 |
| chapter | integer | Opsional, min 1 |
| studio, penulis, network | text | Opsional, max 150 |
| deskripsi | text | Opsional |
| file_path | file | JPG, JPEG, PNG, WEBP; max 10 MB |

Response media: objek data berisi id, judul, tipe, tahun, genre, rating, deskripsi, status, episode, chapter, studio, penulis, network, file_path, file_url, timestamps. Daftar: data array dengan metadata pagination, format Laravel paginator atau resource collection (frontend mendukung keduanya). file_url dapat langsung dimuat via img di frontend. Tidak mengirim file baru saat edit mempertahankan cover lama.

## HTTP status

| Code | Arti dan penanganan |
|---|---|
| 200 | Request berhasil |
| 201 | Resource dibuat |
| 401 | Login salah atau JWT kosong/expired/invalid. Protected request: hapus sesi dan redirect login |
| 403 | JWT valid tetapi bukan creator; tampilkan pesan |
| 404 | Resource tidak ditemukan |
| 422 | Validasi gagal; map errors.field ke pesan di bawah input |
| 429 | Rate limit auth; coba lagi nanti |
| 500 | Masalah server, tidak menampilkan stacktrace di production |

Contoh 422: {"message":"The judul field is required.","errors":{"judul":["The judul field is required."]}}

Backend referensi juga punya endpoint watchlist/users dari Modul 4/5. Tidak disalin ke backend cadangan; pertahankan endpoint tersebut saat menggabungkan dengan project Modul 5 milikmu.
