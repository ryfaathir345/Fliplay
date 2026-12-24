<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('judul')->unique();
            $table->string('tipe', 20);
            $table->string('genre', 100)->nullable();
            $table->decimal('rating', 3, 1)->nullable();
            $table->unsignedSmallInteger('tahun');
            $table->string('status', 50)->nullable();
            $table->unsignedInteger('episode')->nullable();
            $table->unsignedInteger('chapter')->nullable();
            $table->string('studio', 150)->nullable();
            $table->string('penulis', 150)->nullable();
            $table->string('network', 150)->nullable();
            $table->text('deskripsi')->nullable();
            $table->string('file_path')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('media'); }
};
