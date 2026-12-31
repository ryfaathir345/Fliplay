<?php

namespace App\Http\Controllers;

use App\Http\Requests\ReplyReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CreatorStudioReviewController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Review::with(['user', 'content'])
            ->whereHas('content', function ($q) {
                $q->where('user_id', auth('api')->id());
            });

        if ($request->filled('content_id')) {
            $query->where('content_id', $request->integer('content_id'));
        }

        if ($request->string('status')->toString() === 'replied') {
            $query->whereNotNull('creator_reply');
        } elseif ($request->string('status')->toString() === 'unreplied') {
            $query->whereNull('creator_reply');
        }

        $reviews = $query->latest()->get();

        return ReviewResource::collection($reviews);
    }

    public function reply(ReplyReviewRequest $request, Review $review): ReviewResource|JsonResponse
    {
        $review->load('content');

        if (! $review->content || $review->content->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden',
            ], 403);
        }

        $data = $request->validated();

        $review->update([
            'creator_reply' => trim($data['creator_reply']),
            'replied_at' => now(),
        ]);

        $review->load(['user', 'content']);

        return (new ReviewResource($review))
            ->additional(['message' => 'Reply saved successfully']);
    }
}
