# Skenario Demo Modul 6

Jalankan di lingkungan lokal dan ulangi di domain production.
- [ ] Register pengguna baru, coba email kosong atau email duplikat: tampilkan 422 per field; akun baru role user.
- [ ] Login user; tunjukkan token dan role di DevTools → Application → Local Storage serta respons API di Network.
- [ ] Katalog menampilkan GET /media, filter tipe dan cari judul.
- [ ] Menu Creator Studio tersembunyi pada role user, URL creator.html langsung mengarah ke login dengan pesan.
- [ ] Gunakan token user di Postman untuk GET /creator/media: harus 403.
- [ ] Login creator; menu Creator Studio muncul. Tunjukkan GET /auth/me dan /creator/media dengan Authorization Bearer.
- [ ] Submit form kosong: validasi per field tampil; tombol submit dinonaktifkan selama request.
- [ ] Isi judul unik, tipe Anime, tahun 2026, genre, rating; upload gambar JPG/PNG/WebP. Tunjukkan multipart FormData di Network.
- [ ] Konten muncul di Studio dan katalog setelah navigasi; akses file_url API di tab baru.
- [ ] Edit media: ubah judul dan simpan; coba ganti cover. Hapus media yang baru dibuat.
- [ ] Saat di Studio, hapus key token di Local Storage tanpa refresh. Klik Simpan; request protected tidak membawa token, backend 401, frontend redirect login dengan pesan.
- [ ] Login lagi, salin token hanya untuk pengujian di Postman. Klik Keluar; POST /auth/logout. Token lama tidak valid lagi jika dicoba pada GET /auth/me.
- [ ] Uji website pada HP dan desktop. Buka langsung URL Vercel/creator.html tanpa login.
- [ ] Cek README, .env.example, dokumentasi API, dan Postman collection.

## Understanding singkat

- REST API: frontend dan backend berkomunikasi lewat HTTP + JSON. GET baca, POST tambah, PATCH ubah, DELETE hapus.
- JWT: token bertanda tangan yang dibawa dengan header Authorization: Bearer. Backend memverifikasi tanda tangan, expiry dan blacklist; tidak sama dengan password.
- Role: user dapat mengakses katalog, creator dapat mengelola konten. Menu/route guard hanya UX; middleware server adalah kontrol keamanan yang sebenarnya.
- CORS: browser memeriksa origin lintas domain, termasuk preflight OPTIONS ketika memakai Authorization. Set FRONTEND_URL berupa origin yang diizinkan.
- FormData: serialisasi field dan file menjadi multipart/form-data; jangan mengatur header Content-Type manual karena browser harus membuat boundary.
- Error 401 berbeda dari 403: 401 tidak memiliki credential valid, 403 memiliki credential valid tetapi tak berhak. 422 data salah atau kurang sesuai rule.
- apiFetch: wrapper fetch terpusat untuk base URL, header, token, parsing JSON, dan error yang konsisten.
- Deployment: Vercel menyajikan HTML/CSS/JS; Railway menjalankan API dan MySQL. Volume menyimpan file cover sehingga tidak hilang saat redeploy.
