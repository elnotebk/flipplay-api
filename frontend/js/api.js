import { API_BASE_URL, STORAGE_KEYS } from './config.js';

/**
 * Error dari API. `status` dipakai pemanggil untuk membedakan jenis kegagalan
 * (403, 404, 409, 422, ...), `errors` berisi error validasi per field (422).
 */
export class ApiError extends Error {
    constructor(message, status, body = null) {
        super(message);
        this.status = status;
        this.body = body;
        this.errors = body?.errors ?? {};
    }
}

/* ------------------------------------------------------------------ */
/* Sesi (token, role, user) di localStorage                            */
/* ------------------------------------------------------------------ */
export const session = {
    get token() {
        return localStorage.getItem(STORAGE_KEYS.token);
    },
    get role() {
        return localStorage.getItem(STORAGE_KEYS.role);
    },
    get user() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEYS.user));
        } catch {
            return null;
        }
    },
    isLoggedIn() {
        return Boolean(this.token);
    },
    isCreator() {
        return this.isLoggedIn() && this.role === 'creator';
    },
    save({ token, user }) {
        localStorage.setItem(STORAGE_KEYS.token, token);
        localStorage.setItem(STORAGE_KEYS.role, user.role);
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify({ id: user.id, name: user.name, email: user.email }));
    },
    clear() {
        Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    },
};

/* ------------------------------------------------------------------ */
/* Pesan sekali tampil (flash) untuk halaman berikutnya                */
/* ------------------------------------------------------------------ */
export function setFlash(message, type = 'info') {
    sessionStorage.setItem('flipplay_flash', JSON.stringify({ message, type }));
}

export function takeFlash() {
    const raw = sessionStorage.getItem('flipplay_flash');
    sessionStorage.removeItem('flipplay_flash');
    try {
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

/**
 * Dipanggil saat backend membalas 401 di luar proses login:
 * token kedaluwarsa, sudah di-logout (blacklist), atau dihapus lewat DevTools.
 */
export function handleExpiredSession() {
    session.clear();
    setFlash('Sesi kamu telah berakhir, silakan login kembali.', 'error');
    window.location.href = 'login.html';
}

/**
 * Satu-satunya pintu untuk semua request ke API FlipPlay.
 * Base URL, header Authorization, Content-Type, dan pengecekan response.ok
 * hanya ditulis di sini.
 *
 * @param {string} endpoint  contoh: '/media?page=1'
 * @param {object} options   opsi fetch biasa; body boleh object (dikirim JSON) atau FormData
 *                           redirectOn401: false -> jangan alihkan ke login saat 401
 */
export async function apiFetch(endpoint, options = {}) {
    const { redirectOn401 = true, ...fetchOptions } = options;
    const headers = { Accept: 'application/json', ...fetchOptions.headers };

    let body = fetchOptions.body;
    // FormData: JANGAN set Content-Type, browser yang mengisi boundary multipart
    if (body && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }

    const token = session.token;
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, { ...fetchOptions, headers, body });
    } catch {
        // Server mati atau origin frontend belum diizinkan di config/cors.php
        throw new ApiError('Tidak dapat terhubung ke server. Pastikan backend berjalan dan CORS sudah diatur.', 0);
    }

    if (response.status === 401 && redirectOn401) {
        handleExpiredSession();
        throw new ApiError('Sesi berakhir, silakan login ulang.', 401);
    }

    if (response.status === 204) return null;

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        const fallback = {
            401: 'Sesi tidak valid, silakan login ulang.',
            403: 'Akses ditolak: akun kamu tidak memiliki izin untuk aksi ini.',
            404: 'Data tidak ditemukan.',
            413: 'Ukuran file terlalu besar.',
            422: 'Data yang dikirim belum valid.',
        };
        const message =
            response.status === 403 ? fallback[403] : data?.message || fallback[response.status] || `Terjadi kesalahan pada server (${response.status}).`;
        throw new ApiError(message, response.status, data);
    }

    return data;
}

/**
 * Login & register sengaja memakai fetch manual (bukan apiFetch):
 * belum ada token, dan 401 di sini berarti password salah, BUKAN sesi berakhir.
 */
export async function authRequest(endpoint, payload) {
    let response;
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
        });
    } catch {
        throw new ApiError('Tidak dapat terhubung ke server. Pastikan backend berjalan dan CORS sudah diatur.', 0);
    }

    const result = await response.json().catch(() => null);

    if (!response.ok) {
        throw new ApiError(result?.message || 'Permintaan gagal', response.status, result);
    }

    // Response auth TIDAK dibungkus { data: ... }: langsung { message, user, token }
    return result;
}
