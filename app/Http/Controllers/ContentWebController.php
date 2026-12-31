<?php

namespace App\Http\Controllers;

use App\Http\Resources\ContentResource;
use App\Models\Category;
use App\Models\Content;
use Illuminate\Http\Request;
use Illuminate\View\View;

class ContentWebController extends Controller
{
    public function home(): View
    {
        return view('home');
    }

    public function index(Request $request): View
    {
        $categories = Category::orderBy('name')->get();
        $activeCategory = $request->query('category');

        $query = Content::with(['category', 'user'])
            ->where('is_published', true);

        if ($activeCategory) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $activeCategory));
        }

        $contents = ContentResource::collection($query->latest()->get())->resolve();

        return view('contents.index', [
            'contents' => $contents,
            'categories' => $categories,
            'activeCategory' => $activeCategory,
        ]);
    }

    public function reviews(Content $content): View
    {
        abort_unless($content->is_published, 404);

        $content->load(['category', 'user']);

        return view('contents.reviews', [
            'content' => (new ContentResource($content))->resolve(),
        ]);
    }
}
