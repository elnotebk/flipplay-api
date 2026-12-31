<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'title'      => $this->title,
            'type'       => $this->type,
            'genre'      => $this->genre,
            'year'       => $this->year,
            'aura'       => $this->aura,
            'rating'     => $this->rating,
            'cover_path' => $this->cover_path,
            'cover_url'  => $this->cover_path ? Storage::disk('public')->url($this->cover_path) : null,
            'status'     => $this->status,
            'users'      => UserResource::collection($this->whenLoaded('users')),
        ];
    }
}
