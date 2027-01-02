# FlipPlay

FlipPlay adalah katalog film, anime, manga, manhwa, dan komik untuk Praktikum Pemrograman Web. Laravel 13 menyajikan halaman Blade dan REST API dari alamat yang sama. JavaScript memuat katalog dari API, sedangkan MySQL Laragon menyimpan akun, kategori, judul, dan koleksi pengguna.

## Menjalankan di Laragon

Siapkan Git, Composer 2, PHP 8.3 dengan ekstensi `pdo_mysql`, `fileinfo` dan `gd`, serta MySQL Laragon. Halaman demo memakai CSS dan JavaScript yang sudah ada di `public/`, sehingga tidak memerlukan build Node.js.

1. Jalankan MySQL dari Laragon. Di terminal PowerShell Laragon, jalankan perintah berikut untuk instalasi baru.

   ```powershell
   git clone --branch demo-laragon https://github.com/ryfaathir345/Fliplay.git FlipPlay
   Set-Location FlipPlay
   composer install
   Copy-Item .env.example .env
   ```

2. Buat skema MySQL baru bernama `flipplay` lewat HeidiSQL atau terminal.

   ```sql
   CREATE DATABASE IF NOT EXISTS flipplay CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

   Samakan pengaturan di `.env` dengan server MySQL Laragon. Isi `DB_USERNAME` dan `DB_PASSWORD` sesuai akun MySQL lokal. Port bawaan MySQL adalah `3306`.

   ```dotenv
   APP_URL=http://127.0.0.1:8000
   FLIPPLAY_API_URL=/api
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=flipplay
   ```

3. Pada instalasi baru, buat kunci lokal, isi skema dengan data demo, dan mulai server. Jalankan `jwt:secret --force` hanya saat `JWT_SECRET` di `.env` masih kosong. Untuk instalasi yang sudah berjalan, lanjutkan memakai `.env` dan kunci yang ada.

   ```powershell
   php artisan key:generate
   php artisan jwt:secret --force
   php artisan config:clear
   php artisan migrate --seed
   php artisan storage:link
   php -d upload_max_filesize=10M -d post_max_size=12M artisan serve --host=127.0.0.1 --port=8000
   ```

4. Buka [FlipPlay](http://127.0.0.1:8000/). API tersedia di `http://127.0.0.1:8000/api`.

Untuk instalasi baru, [dump data demo MySQL](database/flipplay.sql) juga bisa diimpor ke skema kosong sebagai alternatif `migrate --seed`. Impor ini memuat skema beserta data contoh. Simpan `APP_KEY`, `JWT_SECRET`, dan kredensial MySQL di `.env` lokal. Git mengabaikan file tersebut.

### Akun demo lokal

| Role | Email | Kata sandi demo |
| --- | --- | --- |
| User | `user@flipplay.test` | `password123` |
| Creator | `creator@flipplay.test` | `password123` |

Akun di tabel berasal dari data contoh. Gunakan hanya pada database demo lokal.

## Fitur dan cara memakai

| Fitur | Cara memakai |
| --- | --- |
| Katalog publik | Buka beranda, pilih sorotan atau kartu judul untuk membuka modal detail. Pakai ikon pencarian, menu **Filter**, atau tautan **Rating tertinggi** untuk menjelajahi judul. Pada HP, buka navigasi lewat hamburger. |
| Registrasi dan sesi | Buka **Masuk**, lalu pilih daftar untuk membuat akun user. Kolom kata sandi dilengkapi tombol ikon mata (*show/hide*). Setelah login, nama akun dan tombol **Keluar** ada di menu akun. |
| Koleksi pribadi (`user` saja) | Masuk sebagai `user`, buka modal detail judul di beranda untuk memilih status (`Rencana`, `Sedang dibaca`, `Sedang ditonton`, `Selesai`) serta progres, lalu klik **Tambah ke koleksi**. Kelola seluruh koleksi melalui halaman **Koleksi Saya** (`/collections`). Akun `creator` tidak dapat menambahkan atau mengakses koleksi. |
| Ulasan & balasan kreator | Modal detail menampilkan hingga 3 ulasan terbaru beserta tombol ke halaman semua ulasan (`/contents/{slug}/reviews`) yang menyediakan distribusi rating, filter bintang, dan urutan. Akun `user` dapat memberi rating 1–5 lewat ikon bintang dan menulis ulasan (form otomatis hilang setelah dikirim, dan muncul kembali saat **Edit ulasan** atau **Hapus**). Akun `creator` melihat ulasan masuk pada kontennya di **Creator Studio** dan dapat mengirim **Balasan Kreator**. |
| Creator Studio (`creator` saja) | Masuk sebagai `creator`, buka **Creator Studio** untuk mengelola konten (tambah, edit, unggah cover JPG/PNG/WebP hingga 10 MB, atur publikasi) serta memantau dan membalas ulasan pengguna pada panel **Ulasan Masuk**. |

## Alur yang dijelaskan saat demo

1. **Katalog.** Buka beranda dan lihat `GET /api/contents` serta `GET /api/categories` di tab Network. Blade menyajikan halaman, `public/js/flipplay-catalog.js` mengambil JSON, dan controller mengirim data yang dibaca dari MySQL.
2. **Akun dan akses (RBAC).** Masuk sebagai `user`, coba akses endpoint studio untuk menunjukkan `403`, lalu tambahkan konten ke koleksi dan buka `/collections`. Masuk sebagai `creator`, pastikan endpoint koleksi menolak dengan `403`, lalu buka `/creator-studio`. Middleware `CheckRole` memeriksa role di server; request tanpa token JWT menerima `401`.
3. **Integrasi CRUD & Upload.** Kirim form studio kosong untuk menunjukkan `422`, lalu buat dan publikasikan satu judul demo dengan cover (`201`, tersimpan di `storage/app/public/contents`, API mengembalikan `thumbnail_url`). Edit atau hapus judul yang baru dibuat.
4. **Ulasan & Balasan Kreator.** Masuk sebagai `user`, kirim ulasan bintang 1–5 di modal detail (`POST /api/contents/{content}/reviews`), buka halaman semua ulasan (`/contents/{slug}/reviews`), lalu masuk sebagai `creator` untuk membalas ulasan tersebut dari **Ulasan Masuk** di Creator Studio (`PATCH /api/creator-studio/reviews/{review}/reply`).
5. **Verifikasi API.** Jalankan request terkait di Postman sambil menunjukkan request, autentikasi, status HTTP, dan isi respons. Akhiri dengan logout dan cek token lama menerima `401`.

## Postman dan tes

Impor [FlipPlay API Postman Collection](FlipPlay_API.postman_collection.json), lalu cek variabel `base_url`. Gunakan skema demo yang sudah diisi seed atau impor [database/flipplay.sql](database/flipplay.sql). Jalankan folder sesuai urutan karena request login menyimpan token dan request tambah menyimpan ID untuk tahap berikutnya. Jalankan tahap logout setelah seluruh request yang memakai token. Untuk uji upload, aktifkan field `thumbnail` pada request buat atau edit dan pilih gambar lokal. Lihat hasil pada tab **Test Results**. Request uji membuat pengguna dan konten sementara, jadi jalankan pada database demo.

Endpoint dapat diperiksa dengan `php artisan route:list --path=api`. Jalankan suite aplikasi dengan `php artisan test`. Suite memakai SQLite di memori untuk isolasi dan membutuhkan ekstensi PHP `pdo_sqlite`.

## Status UAP

Fitur tambahan dan penyempurnaan pasca Pra-UAP yang sudah diimplementasikan dan diuji:

### Fitur baru & penyempurnaan
- **Koleksi Pribadi Khusus User**: Pembatasan role `user` pada API koleksi, widget tambah/edit/hapus koleksi langsung di modal detail katalog, serta halaman khusus **Koleksi Saya** (`/collections`) dengan filter status.
- **Ulasan Konten & Halaman Semua Ulasan**: Tabel dan migrasi `reviews`, input rating 5 bintang interaktif, auto-hide form setelah ulasan dikirim (muncul kembali saat edit/hapus), preview maksimal 3 ulasan terbaru di modal detail, serta halaman semua ulasan (`/contents/{slug}/reviews`) lengkap dengan distribusi bintang, filter, dan pengurutan.
- **Balasan Kreator di Creator Studio**: Panel **Ulasan Masuk** pada `/creator-studio` dengan filter status balasan (`Semua`, `Belum dibalas`, `Sudah dibalas`) dan form balasan resmi kreator yang langsung tampil di bawah ulasan publik.
- **UI Halaman Autentikasi**: Tombol toggle visibilitas kata sandi pada `/login` dan `/register` diperbarui menggunakan ikon mata (*eye / eye-off*).
- **Sinkronisasi Database**: Migrasi `2026_12_31_020223_create_reviews_table` dan dump [database/flipplay.sql](database/flipplay.sql) sudah mencakup tabel `reviews`.

### Aturan bisnis & RBAC
- Endpoint terproteksi tanpa token JWT valid ditolak `401 Unauthorized`.
- Pengelolaan koleksi (`/api/collections`) dan pengiriman/edit/hapus ulasan hanya diperbolehkan untuk role `user`; akun `creator` ditolak `403 Forbidden`.
- Konten yang belum dipublikasikan (`is_published = false`) tidak dapat dikoleksi (`422`) maupun diulas (`404`).
- Isi ulasan wajib divalidasi di backend dengan panjang **minimal 10 karakter dan maksimal 500 karakter**, serta menolak ulasan kosong atau yang hanya berisi spasi (`422 Unprocessable Content`).
- Setiap `user` hanya dapat memiliki 1 ulasan per konten (duplikat ditolak `409 Conflict`) dan hanya pemilik ulasan yang dapat mengubah/menghapusnya (`403` untuk milik user lain).
- Panel **Ulasan Masuk** dan balasan ulasan (`/api/creator-studio/reviews*`) hanya dapat diakses oleh role `creator` dan dibatasi khusus untuk konten milik kreator yang bersangkutan (`403` untuk user biasa maupun kreator lain).

### Endpoint & Request Postman yang diuji
- `GET /api/collections`, `POST /api/collections`, `PATCH /api/collections/{collection}`, `DELETE /api/collections/{collection}` (`auth:api` + `role:user`) + uji negatif creator `403`.
- `GET /api/contents/{content}/reviews` (publik, mendukung `?limit=`)
- `POST /api/contents/{content}/reviews`, `PATCH /api/reviews/{review}`, `DELETE /api/reviews/{review}` (`auth:api` + `role:user`)
- `GET /api/creator-studio/reviews`, `PATCH /api/creator-studio/reviews/{review}/reply` (`auth:api` + `role:creator`)

### Status Pengujian
- Seluruh suite otomatis `php artisan test` lulus (**11 tes, 157 assertions**) dan alur antarmuka (desktop & mobile) sudah diverifikasi. Tidak ada bagian yang terkendala.
