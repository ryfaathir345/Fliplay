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
| Registrasi dan sesi | Buka **Masuk**, lalu pilih daftar untuk membuat akun user. Setelah login, nama akun dan tombol **Keluar** ada di menu akun. |
| Creator Studio | Masuk sebagai creator, buka **Creator Studio**, dan tambahkan konten. Pilih kategori, isi judul, kreator, dan genre, lalu pilih cover JPG, PNG, atau WebP hingga 10 MB jika diperlukan. Centang **Publikasikan di katalog** agar judul tampil di beranda. Gunakan **Edit** atau **Hapus** pada daftar studio untuk mengelola judul yang kamu buat. |
| Koleksi pribadi | Dari Postman, login sebagai user lalu jalankan request **List**, **Add**, **Update**, dan **Delete** di folder **User Collections**. Pengguna mengelola status dan progres koleksinya melalui REST API. |

## Alur yang dijelaskan saat demo

1. **Katalog.** Buka beranda dan lihat `GET /api/contents` serta `GET /api/categories` di tab Network. Blade menyajikan halaman, `public/js/flipplay-catalog.js` mengambil JSON, dan controller mengirim data yang dibaca dari MySQL.
2. **Akun dan akses.** Masuk sebagai user, lalu coba akses endpoint studio dengan token user untuk menunjukkan `403`. Masuk sebagai creator dan buka studio. Middleware `CheckRole` memeriksa role di server. Endpoint ber-JWT membutuhkan token valid. Request tanpa token menerima `401`.
3. **Integrasi CRUD.** Kirim form studio kosong untuk menunjukkan `422`, lalu buat dan publikasikan satu judul demo dengan cover. Cocokkan respons `201`, judul di katalog, dan baris pada tabel `contents`. Edit atau hapus judul yang baru dibuat. Untuk unggahan, browser mengirim `FormData`, cover disimpan di `storage/app/public/contents`, dan API mengembalikan `thumbnail_url`.
4. **Verifikasi API.** Jalankan request terkait di Postman sambil menunjukkan request, autentikasi, status HTTP, dan isi respons. Akhiri dengan logout dan cek token lama menerima `401`.

## Postman dan tes

Impor [FlipPlay API Postman Collection](FlipPlay_API.postman_collection.json), lalu cek variabel `base_url`. Gunakan skema demo yang sudah diisi seed. Jalankan folder sesuai urutan karena request login menyimpan token dan request tambah menyimpan ID untuk tahap berikutnya. Jalankan tahap logout setelah seluruh request yang memakai token. Untuk uji upload, aktifkan field `thumbnail` pada request buat atau edit dan pilih gambar lokal. Lihat hasil pada tab **Test Results**. Request uji membuat pengguna dan konten sementara, jadi jalankan pada database demo.

Endpoint dapat diperiksa dengan `php artisan route:list --path=api`. Jalankan suite aplikasi dengan `php artisan test`. Suite memakai SQLite di memori untuk isolasi dan membutuhkan ekstensi PHP `pdo_sqlite`.

## Status UAP

Dokumen ini mencakup persiapan Pra-UAP dan demo fitur yang sudah tersedia. Development Challenge mengikuti paket soal saat UAP. Setelah challenge dikerjakan, lengkapi bagian ini dengan fitur baru, aturan bisnis, endpoint dan request Postman yang diuji, serta bagian yang masih terkendala jika ada.
