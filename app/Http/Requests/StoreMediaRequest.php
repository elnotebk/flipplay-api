<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $presence = $this->isMethod('PATCH') ? 'sometimes' : 'required';
        $media = $this->route('media'); // null saat POST, objek Media saat PATCH

        return [
            'title'  => [$presence, 'string', 'max:255', Rule::unique('media', 'title')->ignore($media)],
            'type'   => [$presence, Rule::in(['anime', 'manga', 'drama', 'light_novel'])],
            'genre'  => [$presence, 'string', 'max:100'],
            'year'   => [$presence, 'integer', 'between:1900,2100'],
            'aura'   => [$presence, Rule::in(['High Energy', 'Melancholy', 'Binge Mode'])],
            'rating' => ['sometimes', 'numeric', 'between:0,10'],
            'cover'  => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Judul media wajib diisi',
            'title.unique'   => 'Judul media sudah ada',
            'type.in'        => 'Jenis harus anime, manga, drama, atau light_novel',
            'aura.in'        => 'Aura harus High Energy, Melancholy, atau Binge Mode',
            'rating.between' => 'Rating harus di antara 0 sampai 10',
            'cover.image'    => 'Cover harus berupa gambar',
            'cover.mimes'    => 'Cover harus berformat jpg, jpeg, png, atau webp',
            'cover.max'      => 'Ukuran cover maksimal 2 MB',
        ];
    }
}
