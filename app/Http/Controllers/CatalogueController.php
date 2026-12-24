<?php

namespace App\Http\Controllers;

use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Throwable;

class CatalogueController extends Controller
{
    private function present(Media $media): array
    {
        return array_merge($media->toArray(), [
            'file_url' => $media->file_path ? Storage::disk('public')->url($media->file_path) : null,
        ]);
    }

    public function index(Request $request)
    {
        $query = Media::query();
        if ($request->filled('search')) $query->whereLike('judul', '%'.$request->query('search').'%', caseSensitive: false);
        if ($request->filled('tipe')) $query->where('tipe', $request->query('tipe'));
        return $query->orderByDesc('id')->paginate(min(100, max(1, (int) $request->query('per_page', 12))))
            ->through(fn (Media $media) => $this->present($media));
    }

    public function show(Media $media)
    {
        return ['data' => $this->present($media)];
    }

    private function validateMedia(Request $request, ?Media $media): array
    {
        $required = $media ? ['sometimes', 'required'] : ['required'];
        $unique = Rule::unique('media', 'judul');
        if ($media) $unique->ignore($media->id);
        return $request->validate([
            'judul' => [...$required, 'string', 'max:255', $unique],
            'tipe' => [...$required, Rule::in(['Anime', 'Manga', 'Drama'])],
            'tahun' => [...$required, 'integer', 'min:1900', 'max:2100'],
            'genre' => 'nullable|string|max:100',
            'status' => 'nullable|string|max:50',
            'rating' => 'nullable|numeric|min:0|max:10',
            'episode' => 'nullable|integer|min:1',
            'chapter' => 'nullable|integer|min:1',
            'studio' => 'nullable|string|max:150',
            'penulis' => 'nullable|string|max:150',
            'network' => 'nullable|string|max:150',
            'deskripsi' => 'nullable|string|max:5000',
            'file_path' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:10240',
        ]);
    }

    private function saveMedia(Request $request, ?Media $media = null)
    {
        $data = $this->validateMedia($request, $media);
        unset($data['file_path']);
        $old = $media?->file_path;
        $new = null;
        if ($request->hasFile('file_path')) {
            $new = $request->file('file_path')->store('media', 'public');
            abort_unless($new, 500, 'Gagal menyimpan cover.');
            $data['file_path'] = $new;
        }
        try {
            if ($media) $media->update($data);
            else $media = Media::create($data);
        } catch (Throwable $e) {
            if ($new) Storage::disk('public')->delete($new);
            throw $e;
        }
        if ($new && $old) Storage::disk('public')->delete($old);
        return $media;
    }

    public function store(Request $request)
    {
        return response()->json(['data' => $this->present($this->saveMedia($request))], 201);
    }
    public function update(Request $request, Media $media)
    {
        return ['data' => $this->present($this->saveMedia($request, $media))];
    }
    public function destroy(Media $media)
    {
        $path = $media->file_path;
        $media->delete();
        if ($path) Storage::disk('public')->delete($path);
        return response()->json(['message' => 'Konten berhasil dihapus.']);
    }
}
