<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['user', 'creator'] as $role) {
            $password = env('DEMO_'.strtoupper($role).'_PASSWORD');
            if (!$password && app()->environment('local', 'testing')) $password = $role === 'creator' ? 'CreatorDemo123!' : 'UserDemo123!';
            if ($password) {
                $user = User::firstOrNew(['email' => $role.'@flipplay.test']);
                $user->forceFill(['name' => ucfirst($role).' Demo', 'role' => $role, 'password' => $password])->save();
            }
        }

        $items = [
            ['Nara dan Peta Langit', 'Anime', 'Petualangan', 8.7, 2025, 'Seorang penjelajah muda memetakan rasi bintang untuk menemukan pulau yang hilang.'],
            ['Halaman Terakhir', 'Manga', 'Misteri', 8.5, 2024, 'Sebuah buku tanpa akhir membawa dua sahabat menyelidiki rahasia perpustakaan kota.'],
            ['Kopi Sebelum Hujan', 'Drama', 'Romansa', 8.9, 2026, 'Pertemuan tak terduga di sebuah kedai kecil mengubah arah kehidupan dua orang.'],
            ['Orbit Senja', 'Anime', 'Fiksi ilmiah', 9.0, 2026, 'Kru sebuah kapal riset menelusuri sinyal misterius dari tepi tata surya.'],
            ['Kebun Seribu Musim', 'Manga', 'Fantasi', 8.3, 2025, 'Seorang tukang kebun menjaga tanaman yang menyimpan kenangan setiap musim.'],
            ['Jalan Pulang', 'Drama', 'Keluarga', 8.1, 2024, 'Setelah bertahun-tahun pergi, seorang fotografer kembali ke kampung halamannya.'],
        ];
        foreach ($items as [$judul, $tipe, $genre, $rating, $tahun, $deskripsi]) {
            Media::firstOrCreate(['judul' => $judul], compact('tipe', 'genre', 'rating', 'tahun', 'deskripsi') + ['status' => 'Selesai']);
        }
    }
}
