// Konfigurasi terpusat frontend FlipPlay.
// Base URL API HANYA ditulis di sini. Saat deploy, cukup ganti nilai ini
// (mis. https://flipplay-api.up.railway.app/api) tanpa menyentuh file lain.
export const API_BASE_URL = 'http://127.0.0.1:8000/api';

// Key penyimpanan sesi di localStorage.
export const STORAGE_KEYS = {
    token: 'flipplay_token',
    role: 'flipplay_role',
    user: 'flipplay_user',
};
