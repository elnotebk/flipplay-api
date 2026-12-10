<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    public function run(): void
    {
        // role tidak ada di $fillable, jadi di-set lewat properti langsung
        $creator = User::firstOrNew(['email' => 'creator@flipplay.test']);
        $creator->name = 'FlipPlay Creator';
        $creator->password = 'password123';
        $creator->role = 'creator';
        $creator->save();
    }
}
