<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Content;
use App\Models\User;
use Illuminate\Database\Seeder;

class ContentSeeder extends Seeder
{
    public function run(): void
    {
        $creator = User::where('role', 'creator')->first();

        if (! $creator) {
            $this->call(CreatorSeeder::class);
            $creator = User::where('role', 'creator')->first();
        }

        $categories = Category::pluck('id', 'slug');

        $contents = [
            [
                'category_slug' => 'komik',
                'title' => 'Gundala: Putra Petir',
                'slug' => 'gundala-putra-petir',
                'creator_name' => 'Hasmi',
                'genre' => 'Action, Superhero',
                'synopsis' => 'Sancaka, seorang peneliti yang tersambar petir dan memperoleh kekuatan super untuk membela keadilan.',
                'release_year' => 1969,
                'total_episodes_or_chapters' => 23,
                'rating' => 8.80,
                'status' => 'completed',
                'is_published' => true,
            ],
            [
                'category_slug' => 'manga',
                'title' => 'Berserk',
                'slug' => 'berserk',
                'creator_name' => 'Kentaro Miura',
                'genre' => 'Action, Adventure, Dark Fantasy',
                'synopsis' => 'Kisah Guts, sang Black Swordsman, dalam perjalanan penuh perjuangan di dunia fantasi gelap.',
                'release_year' => 1989,
                'total_episodes_or_chapters' => 376,
                'rating' => 9.47,
                'status' => 'ongoing',
                'is_published' => true,
            ],
            [
                'category_slug' => 'manga',
                'title' => 'Vagabond',
                'slug' => 'vagabond',
                'creator_name' => 'Takehiko Inoue',
                'genre' => 'Action, Adventure, Drama',
                'synopsis' => 'Adaptasi kisah hidup pendekar pedang legendaris Jepang, Miyamoto Musashi.',
                'release_year' => 1998,
                'total_episodes_or_chapters' => 327,
                'rating' => 9.26,
                'status' => 'ongoing',
                'is_published' => true,
            ],
            [
                'category_slug' => 'manhwa',
                'title' => 'Solo Leveling',
                'slug' => 'solo-leveling',
                'creator_name' => 'Chugong & DUBU',
                'genre' => 'Action, Adventure, Fantasy',
                'synopsis' => 'Sung Jinwoo, hunter terlemah di dunia, bangkit menjadi Shadow Monarch melalui sistem misterius.',
                'release_year' => 2018,
                'total_episodes_or_chapters' => 200,
                'rating' => 9.10,
                'status' => 'completed',
                'is_published' => true,
            ],
            [
                'category_slug' => 'manhwa',
                'title' => 'Omniscient Reader Viewpoint',
                'slug' => 'omniscient-reader-viewpoint',
                'creator_name' => 'Sing Shong & Sleepy-C',
                'genre' => 'Action, Fantasy, Apocalyptic',
                'synopsis' => 'Kim Dokja adalah satu-satunya pembaca novel web yang tiba-tiba berubah menjadi kenyataan.',
                'release_year' => 2020,
                'total_episodes_or_chapters' => 240,
                'rating' => 9.20,
                'status' => 'ongoing',
                'is_published' => true,
            ],
            [
                'category_slug' => 'anime',
                'title' => "Frieren: Beyond Journey's End",
                'slug' => 'frieren-beyond-journeys-end',
                'creator_name' => 'Madhouse',
                'genre' => 'Adventure, Drama, Fantasy',
                'synopsis' => 'Setelah mengalahkan Raja Iblis, penyihir elf Frieren memulai perjalanan baru untuk memahami makna waktu dan manusia.',
                'release_year' => 2023,
                'total_episodes_or_chapters' => 28,
                'rating' => 9.31,
                'status' => 'ongoing',
                'is_published' => true,
            ],
            [
                'category_slug' => 'film',
                'title' => 'Spirited Away',
                'slug' => 'spirited-away',
                'creator_name' => 'Hayao Miyazaki (Studio Ghibli)',
                'genre' => 'Animation, Adventure, Fantasy',
                'synopsis' => 'Chihiro tersesat ke dunia roh dan harus bekerja di pemandian mistis untuk menyelamatkan kedua orang tuanya.',
                'release_year' => 2001,
                'total_episodes_or_chapters' => 1,
                'rating' => 9.05,
                'status' => 'completed',
                'is_published' => true,
            ],
            [
                'category_slug' => 'film',
                'title' => 'Interstellar',
                'slug' => 'interstellar',
                'creator_name' => 'Christopher Nolan',
                'genre' => 'Sci-Fi, Adventure, Drama',
                'synopsis' => 'Sekelompok penjelajah luar angkasa melintasi lubang cacing demi mencari planet baru bagi kelangsungan umat manusia.',
                'release_year' => 2014,
                'total_episodes_or_chapters' => 1,
                'rating' => 8.95,
                'status' => 'completed',
                'is_published' => true,
            ],
        ];

        foreach ($contents as $item) {
            $categoryId = $categories[$item['category_slug']] ?? null;
            if (! $categoryId) {
                continue;
            }

            unset($item['category_slug']);

            Content::updateOrCreate(
                ['slug' => $item['slug']],
                array_merge($item, [
                    'user_id' => $creator->id,
                    'category_id' => $categoryId,
                ])
            );
        }
    }
}
