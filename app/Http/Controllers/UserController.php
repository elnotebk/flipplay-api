<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index()
    {
        return UserResource::collection(User::paginate(10));
    }

    public function collection(User $user)
    {
        return new UserResource($user->load('media'));
    }

    public function addToCollection(Request $request, User $user)
    {
        // User hanya boleh mengubah koleksi miliknya sendiri
        if (auth('api')->id() !== $user->id) {
            return response()->json(['message' => 'Forbidden: hanya bisa mengubah koleksi milik sendiri'], 403);
        }

        $request->validate([
            'media_id' => 'required|integer|exists:media,id',
        ]);

        if ($user->media()->where('media_id', $request->media_id)->exists()) {
            return response()->json(['message' => 'Media sudah ada di koleksi'], 409);
        }

        $user->media()->attach($request->media_id);

        return response()->json(['message' => 'Media berhasil ditambahkan ke koleksi'], 201);
    }

    public function removeFromCollection(User $user, Media $media)
    {
        // User hanya boleh mengubah koleksi miliknya sendiri
        if (auth('api')->id() !== $user->id) {
            return response()->json(['message' => 'Forbidden: hanya bisa mengubah koleksi milik sendiri'], 403);
        }

        if (!$user->media()->where('media_id', $media->id)->exists()) {
            return response()->json(['message' => 'Media tidak ada di koleksi'], 404);
        }

        $user->media()->detach($media->id);

        return response()->json(['message' => 'Media berhasil dihapus dari koleksi']);
    }
}
