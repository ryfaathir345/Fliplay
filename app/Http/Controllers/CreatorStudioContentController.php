<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreContentRequest;
use App\Http\Requests\UpdateContentRequest;
use App\Http\Resources\ContentResource;
use App\Models\Content;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CreatorStudioContentController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $contents = Content::with(['category', 'user'])
            ->where('user_id', auth('api')->id())
            ->latest()
            ->get();

        return ContentResource::collection($contents);
    }

    public function store(StoreContentRequest $request): JsonResponse
    {
        $data = $request->validated();
        unset($data['thumbnail']);

        $data['user_id'] = auth('api')->id();
        $data['slug'] = $this->generateUniqueSlug($data['title']);
        $data['total_episodes_or_chapters'] = $data['total_episodes_or_chapters'] ?? 1;
        $data['rating'] = $data['rating'] ?? 0;
        $data['status'] = $data['status'] ?? 'ongoing';
        $data['is_published'] = $data['is_published'] ?? true;

        if ($request->hasFile('thumbnail')) {
            $data['thumbnail_path'] = $request->file('thumbnail')->store('contents', 'public');
        }

        $content = Content::create($data);
        $content->load(['category', 'user']);

        return (new ContentResource($content))
            ->additional(['message' => 'Content created successfully'])
            ->response()
            ->setStatusCode(201);
    }

    public function show(Content $content): ContentResource|JsonResponse
    {
        if ($content->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden',
            ], 403);
        }

        $content->load(['category', 'user']);

        return new ContentResource($content);
    }

    public function update(UpdateContentRequest $request, Content $content): ContentResource|JsonResponse
    {
        if ($content->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden',
            ], 403);
        }

        $data = $request->validated();
        unset($data['thumbnail']);

        if (isset($data['title']) && $data['title'] !== $content->title) {
            $data['slug'] = $this->generateUniqueSlug($data['title'], $content->id);
        }

        if ($request->hasFile('thumbnail')) {
            if ($content->thumbnail_path) {
                Storage::disk('public')->delete($content->thumbnail_path);
            }
            $data['thumbnail_path'] = $request->file('thumbnail')->store('contents', 'public');
        }

        $content->update($data);
        $content->load(['category', 'user']);

        return (new ContentResource($content))
            ->additional(['message' => 'Content updated successfully']);
    }

    public function destroy(Content $content): JsonResponse
    {
        if ($content->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden',
            ], 403);
        }

        if ($content->thumbnail_path) {
            Storage::disk('public')->delete($content->thumbnail_path);
        }

        $content->delete();

        return response()->json([
            'message' => 'Content deleted successfully',
        ], 200);
    }

    private function generateUniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $baseSlug = Str::slug($title);
        $slug = $baseSlug;
        $counter = 1;

        while (
            Content::where('slug', $slug)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
