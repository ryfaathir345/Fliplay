<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Media extends Model
{
    protected $table = 'media';
    protected $fillable = ['judul', 'tipe', 'genre', 'rating', 'tahun', 'status', 'episode', 'chapter', 'studio', 'penulis', 'network', 'deskripsi', 'file_path'];

    public function favoritedBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'favorites')->withTimestamps();
    }

    protected function casts(): array
    {
        return ['rating' => 'float', 'tahun' => 'integer', 'episode' => 'integer', 'chapter' => 'integer'];
    }
}
