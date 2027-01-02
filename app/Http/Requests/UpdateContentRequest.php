<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateContentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'category_id' => ['sometimes', 'integer', 'exists:categories,id'],
            'title' => ['sometimes', 'string', 'max:255'],
            'creator_name' => ['sometimes', 'string', 'max:255'],
            'genre' => ['sometimes', 'string', 'max:255'],
            'synopsis' => ['nullable', 'string'],
            'release_year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'total_episodes_or_chapters' => ['sometimes', 'integer', 'min:1'],
            'rating' => ['sometimes', 'numeric', 'min:0', 'max:10'],
            'status' => ['sometimes', 'in:ongoing,completed,upcoming'],
            'is_published' => ['sometimes', 'boolean'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ];
    }
}
