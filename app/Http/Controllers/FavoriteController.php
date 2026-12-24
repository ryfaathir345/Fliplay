<?php

namespace App\Http\Controllers;

use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class FavoriteController extends Controller
{
    private function present(Media $media): array
    {
        return array_merge($media->toArray(), [
            'file_url' => $media->file_path ? Storage::disk('public')->url($media->file_path) : null,
            'favorited' => true,
        ]);
    }

    public function index(Request $request)
    {
        $query = $request->user()->favorites();
        if ($request->filled('search')) {
            $query->whereLike('media.judul', '%'.$request->query('search').'%', caseSensitive: false);
        }
        if ($request->filled('tipe')) {
            $query->where('media.tipe', $request->query('tipe'));
        }

        return $query
            ->orderByDesc('favorites.id')
            ->paginate(min(100, max(1, (int) $request->query('per_page', 12))))
            ->through(fn (Media $media) => $this->present($media));
    }

    public function ids(Request $request)
    {
        $ids = $request->user()
            ->favorites()
            ->orderByDesc('favorites.id')
            ->pluck('media.id')
            ->map(fn ($id) => (int) $id)
            ->values();

        return ['data' => $ids];
    }

    public function store(Request $request, Media $media)
    {
        $result = $request->user()->favorites()->syncWithoutDetaching([$media->id]);
        $created = !empty($result['attached']);

        return response()->json([
            'message' => $created ? 'Media ditambahkan ke favorit.' : 'Media sudah ada di favorit.',
            'favorited' => true,
            'media_id' => $media->id,
        ], $created ? 201 : 200);
    }

    public function destroy(Request $request, Media $media)
    {
        $request->user()->favorites()->detach($media->id);

        return response()->json([
            'message' => 'Media dihapus dari favorit.',
            'favorited' => false,
            'media_id' => $media->id,
        ]);
    }
}
