# FlipPlay — Demo Modul 6

Frontend katalog Anime, Manga & Drama dengan HTML, CSS, Vanilla JavaScript serta Laravel 12 REST API + JWT. Desain katalog editorial hijau/krem dibuat baru, dengan backend referensi yang memakai format endpoint FlipPlay Modul 5. Data contoh adalah judul fiktif; upload cover dari file lokal.

## Penting: kelanjutan Modul 5

Modul meminta melanjutkan project Modul 5, bukan membangun ulang. Repository teman (https://github.com/Armeuu/Demo-PWeb) digunakan untuk mempelajari kontrak endpoint, bukan menyalin UI atau memakai database/deployment miliknya. Karena project Modul 5 milikmu belum tersedia di sesi ini, ZIP berisi **frontend baru siap dipasang ke backend lama** dan **backend Laravel cadangan mandiri** untuk uji integrasi jika diperlukan. Backend cadangan hanya mencakup fitur wajib demo Modul 6, bukan seluruh watchlist/relasi atau fitur modul sebelumnya.

Untuk tugas akhir, salin folder `frontend/` ke project Modul 5 milikmu tanpa menimpa controller, migration, database, atau .env. Periksa `php artisan route:list --path=api`, pastikan response login berisi token dan user.role, dan cek nama field dengan API.md. Jika endpoint creator berbeda, sesuaikan CREATOR_MEDIA_PATH pada frontend/js/config.js. Sesuaikan CORS dengan URL frontend. Gunakan README ini dan Postman collection yang sesuai setelah memverifikasi endpoint. Jangan deploy source teman tanpa izin.

## Jalankan lokal dengan MySQL Laragon

Gunakan PHP 8.2 atau lebih baru, Composer 2, dan ekstensi `pdo_mysql`, mbstring, openssl, fileinfo, DOM, dan zip. Frontend lokal bisa disajikan langsung dengan PHP.

1. Jalankan MySQL dari Laragon. Dari terminal PowerShell Laragon, buat skema untuk Modul 6.

```powershell
mysql --host=127.0.0.1 --port=3306 --user=root --execute="CREATE DATABASE IF NOT EXISTS flipplay_modul6 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

2. Buka terminal di folder FlipPlay. Blok inisialisasi membuat kunci hanya jika `.env` belum ada. Jika sudah ada, pertahankan `APP_KEY` dan `JWT_SECRET` lalu cocokkan pengaturan `DB_*` dengan [`.env.example`](.env.example) dan kredensial MySQL Laragon.

```powershell
composer install
if (!(Test-Path -LiteralPath .env)) {
    Copy-Item .env.example .env
    php artisan key:generate
    php artisan jwt:secret
}
php artisan config:clear
php artisan migrate --seed
php artisan storage:link
php -d upload_max_filesize=10M -d post_max_size=12M artisan serve --host=127.0.0.1 --port=8000
```

Konfigurasi lokal memakai `DB_CONNECTION=mysql` dan `DB_DATABASE=flipplay_modul6`. API berjalan di http://127.0.0.1:8000/api.

3. Buka terminal kedua (folder root yang sama):

```sh
php -S 127.0.0.1:5500 -t frontend
```

4. Buka http://127.0.0.1:5500. Jika host atau port backend berubah, sesuaikan `frontend/js/config.js` dan `APP_URL` di `.env` agar URL cover mengikuti alamat backend. Jika origin frontend berubah, sesuaikan juga `FRONTEND_URL` di `.env`.

### Akun demo cadangan lokal
| Role | Email | Password lokal default |
|---|---|---|
| user | user@flipplay.test | UserDemo123! |
| creator | creator@flipplay.test | CreatorDemo123! |

Seeder hanya membuat akun dengan password default jika APP_ENV local/testing. Pada production set DEMO_USER_PASSWORD dan DEMO_CREATOR_PASSWORD sendiri sebelum seed. Jangan gunakan password contoh di production dan jangan commit nilai rahasia.

## Deployment Railway + Vercel

Gunakan satu repositori GitHub milikmu. Service backend memakai `Dockerfile` dari root repositori. Project Vercel memakai `frontend/vercel.json` dari folder `frontend`. Publikasi memerlukan akun dan domain Railway serta Vercel.

### A. Railway backend

1. Push project milikmu ke repository baru, pastikan .env, vendor, node_modules, database lokal, dan kredensial tidak ikut.
2. Buat project Railway baru, tambah service MySQL, lalu tambah service backend dari repositori GitHub. Di pengaturan backend pakai root repositori, builder Dockerfile, healthcheck `/up`, dan timeout 120 detik. Pakai perintah startup bawaan Dockerfile dan biarkan Railway menetapkan `PORT`. Pengaturan ini berlaku untuk service baru yang dibuat dari dashboard. [Dockerfiles Railway](https://docs.railway.com/guides/dockerfiles) · [Healthchecks](https://docs.railway.com/deployments/healthchecks) · [Status railway.json](https://docs.railway.com/config-as-code).
3. Tambahkan variabel di service backend. Sesuaikan referensi `MySQL` dengan nama service database di project. [MySQL Railway](https://docs.railway.com/databases/mysql).

```env
APP_NAME=FlipPlay
APP_ENV=production
APP_DEBUG=false
APP_KEY=base64:... (buat sendiri)
JWT_SECRET=... (buat sendiri)
JWT_TTL=60
JWT_BLACKLIST_ENABLED=true
APP_URL=https://DOMAIN-BACKEND-KAMU.up.railway.app
DB_CONNECTION=mysql
DB_HOST=${{MySQL.MYSQLHOST}}
DB_PORT=${{MySQL.MYSQLPORT}}
DB_DATABASE=${{MySQL.MYSQLDATABASE}}
DB_USERNAME=${{MySQL.MYSQLUSER}}
DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
CACHE_STORE=database
SESSION_DRIVER=database
QUEUE_CONNECTION=database
LOG_CHANNEL=stderr
FRONTEND_URL=https://DOMAIN-FRONTEND-KAMU.vercel.app
DEMO_USER_PASSWORD=... (password demo pilihanmu)
DEMO_CREATOR_PASSWORD=... (password creator kuat dan unik)
```

Untuk mendapatkan kunci production terpisah, jalankan `php artisan key:generate --show` dan `php artisan jwt:secret --show`. Simpan hasilnya di variabel Railway.

4. Tambahkan volume di service backend pada `/app/storage/app/public` agar cover bertahan saat redeploy. Saat container mulai, Dockerfile menyiapkan izin tulis volume dan `storage:link`, menjalankan `migrate --force`, lalu memulai Apache. Buat domain publik backend di menu Networking. Isi `APP_URL` dengan origin HTTPS domain tersebut. [Volume Railway](https://docs.railway.com/volumes).
5. Setelah backend berhasil mulai, buka shell container dengan `railway ssh`, pilih service backend, lalu jalankan `php artisan db:seed --force` dari `/app` untuk mengisi data demo. Seeder menetapkan ulang password akun demo dari variabel Railway jika dijalankan kembali. [Railway SSH](https://docs.railway.com/cli/ssh).
6. Cek `/up` dan `/api/media` pada domain Railway. Setelah Vercel terhubung, uji login, unggah cover, buka `file_url`, dan pastikan token yang sudah logout mendapat HTTP 401.

### B. Vercel frontend

1. Impor repositori yang sama pada Vercel. Pilih Root Directory `frontend`, Framework Preset **Other** dan Node.js 22 atau lebih baru. Konfigurasi repositori memakai `node build.mjs` dan output `dist`. [Konfigurasi build Vercel](https://vercel.com/docs/builds/configure-a-build).
2. Tambahkan `FLIPPLAY_API_BASE_URL` di pengaturan Environment Variables Vercel, misalnya `https://DOMAIN-BACKEND-KAMU.up.railway.app/api`. Build menulis URL tersebut ke `dist/js/config.js` dan akan gagal jika URL belum diisi atau formatnya salah.
3. Setelah domain Vercel tersedia, isi `FRONTEND_URL` pada service Railway dengan origin HTTPS Vercel tanpa path. Jika diperlukan, cantumkan beberapa origin dipisahkan koma. Deploy ulang backend.
4. Ulangi [skenario demo](DEMO_CHECKLIST.md) pada domain production, termasuk buka langsung `/creator.html` dari sesi tanpa login.

## Dokumentasi dan pengujian

- API.md: kontrak endpoint, status HTTP, body dan FormData.
- FlipPlay.postman_collection.json: skenario registrasi, login kedua role, media, 401/403/422, upload, edit, hapus, dan logout. Atur baseUrl dan password pada variable collection sebelum menjalankan.
- `php artisan test` menjalankan suite backend dengan database SQLite di memori untuk isolasi pengujian. Database lokal aplikasi tetap menggunakan MySQL Laragon. `node --test tests/frontend/api.test.cjs` menjalankan pengujian frontend.
- DEMO_CHECKLIST.md: skenario presentasi dan ringkasan konsep.

## Struktur

```
app/Http/Controllers/  # AccountController & CatalogueController (backend cadangan)
app/Http/Middleware/   # CreatorOnly
app/Models/
database/              # migration dan seeder
frontend/
  index.html           # katalog + filter + detail
  login.html
  register.html
  creator.html         # creator-only studio
  css/style.css
  js/config.js         # URL API & path creator
  js/api.js            # apiFetch, sesi JWT, nav, guard, error
  js/auth.js
  js/home.js
  js/studio.js
Dockerfile
railway.json
API.md
DEMO_CHECKLIST.md
```

Referensi: Modul 6 PDF (halaman 28–30) dan kontrak API repository Armeuu/Demo-PWeb. Backend cadangan menggunakan skeleton resmi Laravel 12 (MIT). Frontend dan controller dibuat baru.

### Status verifikasi

- Demo lokal lulus dengan Laravel, MySQL 8.4 Laragon, dan Edge pada viewport desktop dan emulasi ponsel. Pengujian mencakup registrasi, login, role, filter, detail, CRUD, upload PNG/JPG/WebP, akses cover, 401 dan logout.
- Kelima tes Laravel, kelima tes JavaScript, dan 15 request dalam Postman collection melalui Newman lulus. Build frontend Vercel juga berhasil dengan URL API HTTPS uji.
- Verifikasi production dilakukan setelah domain Railway dan Vercel terhubung.
