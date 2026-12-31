<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Media extends Model
{
    public const STATUS_DRAFT = 'draft';
    public const STATUS_PUBLISHED = 'published';
    public const STATUSES = [self::STATUS_DRAFT, self::STATUS_PUBLISHED];

    protected $table = 'media';

    // Status awal konten ditentukan backend, bukan frontend
    protected $attributes = [
        'status' => self::STATUS_DRAFT,
    ];

    // 'status' sengaja TIDAK ada di $fillable: hanya bisa diubah lewat updateStatus()

    protected $fillable = ['title', 'type', 'genre', 'year', 'aura', 'rating', 'cover_path'];

    protected $casts = [
        'year'   => 'integer',
        'rating' => 'float',
    ];

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    /** Hanya konten yang boleh dilihat pengguna di katalog. */
    public function scopePublished($query)
    {
        return $query->where('status', self::STATUS_PUBLISHED);
    }

    public function scopeSearch($query, ?string $keyword)
    {
        return $keyword ? $query->where('title', 'like', "%{$keyword}%") : $query;
    }
}
