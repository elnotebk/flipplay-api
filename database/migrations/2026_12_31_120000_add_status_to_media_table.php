<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('media', function (Blueprint $table) {
            // Hanya 2 status yang diterima; konten baru otomatis 'draft'
            $table->enum('status', ['draft', 'published'])->default('draft')->after('cover_path');
        });

        // Konten lama sudah tampil di katalog sebelum fitur ini ada, jadi tetap published
        DB::table('media')->update(['status' => 'published']);
    }

    public function down(): void
    {
        Schema::table('media', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }
};
