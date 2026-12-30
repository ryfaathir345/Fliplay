<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    /**
     * Membuat akun creator melalui seeder karena role tidak boleh ditentukan dari register.
     */
    public function run(): void
    {
        $creator = User::firstOrNew(['email' => 'creator@flipplay.test']);
        $creator->name = 'FlipPlay Creator';
        $creator->password = 'password123';
        $creator->role = 'creator';
        $creator->save();
    }
}
