<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreReviewRequest;
use App\Http\Requests\UpdateReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\Content;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Throwable;

class ReviewController extends Controller
{
    public function index(Request $request, Content $content): AnonymousResourceCollection|JsonResponse
    {
        if (! $content->is_published) {
            return response()->json([
                'message' => 'Content not found',
            ], 404);
        }

        $baseQuery = Review::where('content_id', $content->id);
        $totalReviews = (clone $baseQuery)->count();
        $averageRating = $totalReviews > 0 ? round((float) (clone $baseQuery)->avg('rating'), 2) : null;

        $query = Review::with('user')
            ->where('content_id', $content->id)
            ->latest();

        $limit = $request->integer('limit');
        if ($limit > 0) {
            $query->limit(min($limit, 50));
        }

        $reviews = $query->get();

        $ownReview = null;
        if ($token = $request->bearerToken()) {
            try {
                auth('api')->forgetUser();
                auth('api')->setToken($token);
                $authUser = auth('api')->user();
                if ($authUser && $authUser->role === 'user') {
                    $existingOwn = $reviews->firstWhere('user_id', $authUser->id)
                        ?? Review::with('user')
                            ->where('content_id', $content->id)
                            ->where('user_id', $authUser->id)
                            ->first();
                    if ($existingOwn) {
                        $ownReview = (new ReviewResource($existingOwn))->resolve($request);
                    }
                }
            } catch (Throwable) {
                $ownReview = null;
            }
        }

        return ReviewResource::collection($reviews)->additional([
            'meta' => [
                'total_reviews' => $totalReviews,
                'average_rating' => $averageRating,
                'has_more' => $totalReviews > $reviews->count(),
                'own_review' => $ownReview,
            ],
        ]);
    }

    public function store(StoreReviewRequest $request, Content $content): JsonResponse
    {
        if (! $content->is_published) {
            return response()->json([
                'message' => 'Content not found',
            ], 404);
        }

        $exists = Review::where('user_id', auth('api')->id())
            ->where('content_id', $content->id)
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'You have already reviewed this content',
            ], 409);
        }

        $data = $request->validated();

        $review = Review::create([
            'user_id' => auth('api')->id(),
            'content_id' => $content->id,
            'rating' => $data['rating'],
            'comment' => trim($data['comment']),
        ]);

        $review->load(['user', 'content']);

        return (new ReviewResource($review))
            ->additional(['message' => 'Review submitted successfully'])
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateReviewRequest $request, Review $review): ReviewResource|JsonResponse
    {
        if ($review->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden',
            ], 403);
        }

        $data = $request->validated();
        if (isset($data['comment'])) {
            $data['comment'] = trim($data['comment']);
        }

        $review->update($data);
        $review->load(['user', 'content']);

        return (new ReviewResource($review))
            ->additional(['message' => 'Review updated successfully']);
    }

    public function destroy(Review $review): JsonResponse
    {
        if ($review->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden',
            ], 403);
        }

        $review->delete();

        return response()->json([
            'message' => 'Review deleted successfully',
        ], 200);
    }
}
