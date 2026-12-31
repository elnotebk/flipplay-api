<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaStatusRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    /** Katalog pengguna: hanya konten published. */
    public function index(Request $request)
    {
        $media = Media::with('users')
            ->published()
            ->search($request->query('title'))
            ->when($request->query('aura'), fn ($q, $aura) => $q->where('aura', $aura))
            ->orderByDesc('id') // konten terbaru tampil paling atas
            ->paginate(10);

        return MediaResource::collection($media);
    }

    /** Detail untuk pengguna: konten draft dianggap tidak ada (404). */
    public function show(Media $media)
    {
        if ($media->status !== Media::STATUS_PUBLISHED) {
            return response()->json(['message' => 'Konten tidak ditemukan'], 404);
        }

        return new MediaResource($media->load('users'));
    }

    /** Creator Studio: semua konten, draft maupun published. */
    public function studioIndex(Request $request)
    {
        $media = Media::with('users')
            ->search($request->query('title'))
            ->orderByDesc('id')
            ->paginate(10);

        return MediaResource::collection($media);
    }

    public function studioShow(Media $media)
    {
        return new MediaResource($media->load('users'));
    }

    /** Ubah status publikasi: draft <-> published (khusus creator). */
    public function updateStatus(UpdateMediaStatusRequest $request, Media $media)
    {
        $media->status = $request->validated('status');
        $media->save();

        return new MediaResource($media);
    }

    public function store(StoreMediaRequest $request)
    {
        $data = $request->safe()->except('cover');

        if ($request->hasFile('cover')) {
            // disimpan di storage/app/public/covers
            $data['cover_path'] = $request->file('cover')->store('covers', 'public');
        }

        $media = Media::create($data);

        return (new MediaResource($media))->response()->setStatusCode(201);
    }

    public function update(StoreMediaRequest $request, Media $media)
    {
        $data = $request->safe()->except('cover');

        if ($request->hasFile('cover')) {
            // hapus cover lama supaya storage tidak menumpuk
            if ($media->cover_path) {
                Storage::disk('public')->delete($media->cover_path);
            }
            $data['cover_path'] = $request->file('cover')->store('covers', 'public');
        }

        $media->update($data);

        return new MediaResource($media);
    }

    public function destroy(Media $media)
    {
        if ($media->cover_path) {
            Storage::disk('public')->delete($media->cover_path);
        }

        $media->delete();

        return response()->json(['message' => 'Media berhasil dihapus']);
    }
}
