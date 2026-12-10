<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Media extends Model
{
    protected $table = 'media';

    protected $fillable = ['title', 'type', 'genre', 'year', 'aura', 'rating'];

    protected $casts = [
        'year'   => 'integer',
        'rating' => 'float',
    ];

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    public function scopeSearch($query, ?string $keyword)
    {
        return $keyword ? $query->where('title', 'like', "%{$keyword}%") : $query;
    }
}


/**
 * Model dan relasi
 */
