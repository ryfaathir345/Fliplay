<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReviewResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'rating' => $this->rating,
            'comment' => $this->comment,
            'creator_reply' => $this->creator_reply,
            'replied_at' => $this->replied_at,
            'user' => $this->whenLoaded('user', function (): array {
                return [
                    'id' => $this->user->id,
                    'name' => $this->user->name,
                ];
            }),
            'content' => $this->whenLoaded('content', function (): array {
                return [
                    'id' => $this->content->id,
                    'title' => $this->content->title,
                    'slug' => $this->content->slug,
                    'creator_name' => $this->content->creator_name,
                ];
            }),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
