<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->comment)) {
            $this->merge([
                'comment' => trim($this->comment),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'rating' => ['sometimes', 'integer', 'between:1,5'],
            'comment' => ['sometimes', 'required', 'string', 'min:10', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'comment.required' => 'Isi ulasan wajib diisi dan tidak boleh hanya berisi spasi.',
            'comment.min' => 'Isi ulasan minimal 10 karakter.',
            'comment.max' => 'Isi ulasan maksimal 500 karakter.',
        ];
    }
}
