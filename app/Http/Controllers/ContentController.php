<?php

namespace App\Http\Controllers;

use App\Http\Resources\ContentResource;
use App\Models\Content;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ContentController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Content::with(['category', 'user'])
            ->where('is_published', true);

        if ($request->filled('category')) {
            $category = $request->string('category')->toString();
            $query->whereHas('category', function ($q) use ($category) {
                $q->where('slug', $category)->orWhere('name', 'like', "%{$category}%");
            });
        }

        if ($request->filled('genre')) {
            $genre = $request->string('genre')->toString();
            $query->where('genre', 'like', "%{$genre}%");
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('creator_name', 'like', "%{$search}%")
                    ->orWhere('genre', 'like', "%{$search}%");
            });
        }

        $contents = $query->latest()->get();

        return ContentResource::collection($contents);
    }

    public function show(Content $content): ContentResource|JsonResponse
    {
        if (! $content->is_published) {
            return response()->json([
                'message' => 'Content not found',
            ], 404);
        }

        $content->load(['category', 'user']);

        return new ContentResource($content);
    }
}
