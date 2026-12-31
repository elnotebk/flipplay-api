<?php

namespace App\Http\Requests;

use App\Models\Media;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMediaStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // role creator sudah dicek middleware role:creator
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in(Media::STATUSES)],
        ];
    }

    public function messages(): array
    {
        return [
            'status.required' => 'Status publikasi wajib diisi',
            'status.in'       => 'Status harus draft atau published',
        ];
    }
}
