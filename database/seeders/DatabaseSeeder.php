<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            CreatorSeeder::class,
            CategorySeeder::class,
            ContentSeeder::class,
        ]);

        // Akun user biasa untuk pengujian RBAC (role default = 'user')
        $user = User::firstOrNew(['email' => 'user@flipplay.test']);
        $user->name = 'FlipPlay Reader';
        $user->password = 'password123';
        $user->save();
    }
}
