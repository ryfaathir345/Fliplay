<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('creator_name');
            $table->string('genre');
            $table->text('synopsis')->nullable();
            $table->unsignedSmallInteger('release_year')->nullable();
            $table->unsignedInteger('total_episodes_or_chapters')->default(1);
            $table->decimal('rating', 3, 2)->default(0.00);
            $table->enum('status', ['ongoing', 'completed', 'upcoming'])->default('ongoing');
            $table->boolean('is_published')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contents');
    }
};
