<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| PUBLIC ROUTE (tanpa token)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Katalog media boleh dilihat siapa saja
Route::get('/media', [MediaController::class, 'index']);
Route::get('/media/{media}', [MediaController::class, 'show']);

/*
|--------------------------------------------------------------------------
| PROTECTED ROUTE (wajib token) -> 401 jika tanpa token
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {

    Route::prefix('auth')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    // Koleksi pengguna: role user & creator
    Route::get('/users/{user}/collection', [UserController::class, 'collection']);
    Route::post('/users/{user}/collection', [UserController::class, 'addToCollection']);
    Route::delete('/users/{user}/collection/{media}', [UserController::class, 'removeFromCollection']);

    /*
    |----------------------------------------------------------------------
    | CREATOR STUDIO -> hanya role creator (403 untuk role user)
    |----------------------------------------------------------------------
    */
    Route::middleware('role:creator')->prefix('studio')->group(function () {
        Route::get('/media', [MediaController::class, 'studioIndex']);
        Route::post('/media', [MediaController::class, 'store']);
        Route::get('/media/{media}', [MediaController::class, 'studioShow']);
        Route::patch('/media/{media}', [MediaController::class, 'update']);
        Route::patch('/media/{media}/status', [MediaController::class, 'updateStatus']); // draft <-> published
        Route::delete('/media/{media}', [MediaController::class, 'destroy']);

        Route::get('/users', [UserController::class, 'index']);
    });
});
