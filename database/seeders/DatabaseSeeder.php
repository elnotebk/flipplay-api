<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $media = [
            ['title' => "Frieren: Beyond Journey's End", 'type' => 'anime', 'genre' => 'Fantasy', 'year' => 2023, 'aura' => 'Melancholy', 'rating' => 9.3],
            ['title' => 'Jujutsu Kaisen', 'type' => 'anime', 'genre' => 'Action', 'year' => 2020, 'aura' => 'High Energy', 'rating' => 8.7],
            ['title' => 'Chainsaw Man', 'type' => 'manga', 'genre' => 'Action', 'year' => 2018, 'aura' => 'High Energy', 'rating' => 8.6],
            ['title' => 'Vinland Saga', 'type' => 'manga', 'genre' => 'Historical', 'year' => 2005, 'aura' => 'Melancholy', 'rating' => 8.9],
            ['title' => 'Goblin', 'type' => 'drama', 'genre' => 'Fantasy', 'year' => 2016, 'aura' => 'Melancholy', 'rating' => 8.8],
            ['title' => 'Reply 1988', 'type' => 'drama', 'genre' => 'Slice of Life', 'year' => 2015, 'aura' => 'Binge Mode', 'rating' => 9.0],
            ['title' => 'Sword Art Online', 'type' => 'light_novel', 'genre' => 'Adventure', 'year' => 2009, 'aura' => 'High Energy', 'rating' => 7.8],
            ['title' => 'Mushoku Tensei', 'type' => 'light_novel', 'genre' => 'Isekai', 'year' => 2012, 'aura' => 'Binge Mode', 'rating' => 8.5],
        ];

        foreach ($media as $item) {
            $row = Media::firstOrCreate(['title' => $item['title']], $item);

            // Data contoh langsung dipublikasikan supaya katalog tidak kosong
            if ($row->wasRecentlyCreated) {
                $row->status = Media::STATUS_PUBLISHED;
                $row->save();
            }
        }

        // Akun user biasa (role default 'user')
        User::firstOrCreate(
            ['email' => 'nisa@example.com'],
            ['name' => 'Nisa', 'password' => 'password123']
        );

        // Akun creator lewat seeder khusus
        $this->call(CreatorSeeder::class);
    }
}
