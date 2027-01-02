<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCollectionRequest extends FormRequest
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
            'content_id' => [
                'required',
                'integer',
                Rule::exists('contents', 'id')->where('is_published', true),
            ],
            'status' => ['nullable', 'in:plan_to_consume,reading,watching,completed'],
            'progress' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
