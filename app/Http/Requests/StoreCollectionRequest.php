<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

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
            'content_id' => ['required', 'integer', 'exists:contents,id'],
            'status' => ['nullable', 'in:plan_to_consume,reading,watching,completed'],
            'progress' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
