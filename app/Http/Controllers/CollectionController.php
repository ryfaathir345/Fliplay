<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCollectionRequest;
use App\Http\Requests\UpdateCollectionRequest;
use App\Http\Resources\CollectionResource;
use App\Models\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CollectionController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $collections = Collection::with(['content.category', 'content.user'])
            ->where('user_id', auth('api')->id())
            ->latest()
            ->get();

        return CollectionResource::collection($collections);
    }

    public function store(StoreCollectionRequest $request): JsonResponse
    {
        $data = $request->validated();

        $exists = Collection::where('user_id', auth('api')->id())
            ->where('content_id', $data['content_id'])
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Content is already in your collection',
            ], 409);
        }

        $collection = Collection::create([
            'user_id' => auth('api')->id(),
            'content_id' => $data['content_id'],
            'status' => $data['status'] ?? 'plan_to_consume',
            'progress' => $data['progress'] ?? 0,
        ]);

        $collection->load(['content.category', 'content.user']);

        return (new CollectionResource($collection))
            ->additional(['message' => 'Content added to collection'])
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateCollectionRequest $request, Collection $collection): CollectionResource|JsonResponse
    {
        if ($collection->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden',
            ], 403);
        }

        $collection->update($request->validated());
        $collection->load(['content.category', 'content.user']);

        return (new CollectionResource($collection))
            ->additional(['message' => 'Collection updated successfully']);
    }

    public function destroy(Collection $collection): JsonResponse
    {
        if ($collection->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden',
            ], 403);
        }

        $collection->delete();

        return response()->json([
            'message' => 'Content removed from collection',
        ], 200);
    }
}
