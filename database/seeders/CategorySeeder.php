<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name' => 'Komik',
                'slug' => 'komik',
                'description' => 'Koleksi komik lokal dan internasional berbagai genre.',
            ],
            [
                'name' => 'Manga',
                'slug' => 'manga',
                'description' => 'Komik Jepang populer dari berbagai majalah dan mangaka terbaik.',
            ],
            [
                'name' => 'Manhwa',
                'slug' => 'manhwa',
                'description' => 'Komik Korea berwarna (webtoon) dengan alur penuh aksi dan fantasi.',
            ],
            [
                'name' => 'Anime',
                'slug' => 'anime',
                'description' => 'Serial animasi Jepang dengan kualitas animasi dan cerita terbaik.',
            ],
            [
                'name' => 'Film',
                'slug' => 'film',
                'description' => 'Film layar lebar pilihan dari berbagai genre dan sutradara.',
            ],
        ];

        foreach ($categories as $category) {
            Category::updateOrCreate(
                ['slug' => $category['slug']],
                $category
            );
        }
    }
}
