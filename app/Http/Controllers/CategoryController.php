<?php

namespace App\Http\Controllers;

use App\Http\Resources\CategoryResource;
use App\Http\Resources\ContentResource;
use App\Models\Category;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $categories = Category::withCount([
            'contents' => fn ($query) => $query->where('is_published', true),
        ])->orderBy('name')->get();

        return CategoryResource::collection($categories);
    }

    public function show(Category $category): JsonResponse
    {
        $contents = $category->contents()
            ->with(['category', 'user'])
            ->where('is_published', true)
            ->latest()
            ->get();

        return response()->json([
            'category' => new CategoryResource($category),
            'contents' => ContentResource::collection($contents),
        ]);
    }
}
