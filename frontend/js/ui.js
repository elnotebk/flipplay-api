import { apiFetch, session, setFlash, takeFlash } from './api.js';

/**
 * Escape teks sebelum dimasukkan lewat innerHTML.
 * Judul/genre media diketik creator lalu ditampilkan ke user lain, jadi tanpa
 * escape ada celah XSS yang bisa mencuri token dari localStorage.
 */
export function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[ch]);
}

/* ------------------------------------------------------------------ */
/* Pesan status / notifikasi                                           */
/* ------------------------------------------------------------------ */
export function showAlert(el, message, type = 'info') {
    if (!el) return;
    el.textContent = message;
    el.className = `alert alert-${type}`;
    el.hidden = !message;
}

export function hideAlert(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
}

/** Tampilkan flash dari halaman sebelumnya (mis. "sesi berakhir"). */
export function showFlash(el) {
    const flash = takeFlash();
    if (flash) showAlert(el, flash.message, flash.type);
}

/* ------------------------------------------------------------------ */
/* Error validasi per field (422)                                      */
/* ------------------------------------------------------------------ */
export function showFieldErrors(form, errors = {}) {
    Object.entries(errors).forEach(([field, messages]) => {
        const errorEl = form.querySelector(`#error-${field}`);
        if (errorEl) errorEl.textContent = messages[0];
        form.querySelector(`[name="${field}"]`)?.classList.add('is-invalid');
    });
}

export function clearFieldErrors(form) {
    form.querySelectorAll('[id^="error-"]').forEach((el) => (el.textContent = ''));
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
}

/* ------------------------------------------------------------------ */
/* Loading state tombol (cegah double-submit)                          */
/* ------------------------------------------------------------------ */
export function setButtonLoading(button, isLoading, loadingText = 'Memproses...') {
    if (!button) return;
    if (isLoading) {
        button.dataset.label = button.textContent;
        button.textContent = loadingText;
        button.disabled = true;
    } else {
        button.textContent = button.dataset.label || button.textContent;
        button.disabled = false;
    }
}

/* ------------------------------------------------------------------ */
/* Navbar: menu menyesuaikan status login & role                       */
/* ------------------------------------------------------------------ */
export function renderNavigation() {
    const studioMenu = document.querySelector('#creator-studio-menu');
    const guestMenu = document.querySelector('#guest-menu');
    const userMenu = document.querySelector('#user-menu');
    const userName = document.querySelector('#nav-user-name');

    // Menu Creator Studio HANYA untuk role creator (kosmetik; proteksi asli di backend)
    studioMenu?.classList.toggle('hidden', !session.isCreator());

    const loggedIn = session.isLoggedIn();
    guestMenu?.classList.toggle('hidden', loggedIn);
    userMenu?.classList.toggle('hidden', !loggedIn);

    if (userName && loggedIn) {
        const user = session.user;
        userName.textContent = `${user?.name ?? 'Pengguna'} · ${session.role}`;
    }

    document.querySelector('#logout-btn')?.addEventListener('click', logout);
}

export async function logout(event) {
    const button = event?.currentTarget;
    setButtonLoading(button, true, 'Keluar...');
    try {
        // Token di-blacklist di server, bukan hanya dihapus dari browser
        await apiFetch('/auth/logout', { method: 'POST', redirectOn401: false });
    } catch {
        // Tetap lanjut hapus token di client walau request gagal (mis. token sudah kedaluwarsa)
    } finally {
        session.clear();
        setFlash('Kamu berhasil logout.', 'success');
        window.location.href = 'login.html';
    }
}

/* ------------------------------------------------------------------ */
/* Format tampilan media                                               */
/* ------------------------------------------------------------------ */
export const TYPE_LABELS = {
    anime: 'Anime',
    manga: 'Manga',
    drama: 'Drama',
    light_novel: 'Light Novel',
};

export function auraClass(aura) {
    return {
        'High Energy': 'aura-energy',
        Melancholy: 'aura-melancholy',
        'Binge Mode': 'aura-binge',
    }[aura] ?? '';
}

export function coverHtml(media, className = 'cover') {
    if (media.cover_url) {
        return `<img class="${className}" src="${escapeHtml(media.cover_url)}" alt="Cover ${escapeHtml(media.title)}" loading="lazy">`;
    }
    const initial = escapeHtml((media.title || '?').trim().charAt(0).toUpperCase());
    return `<div class="${className} cover-placeholder ${auraClass(media.aura)}"><span>${initial}</span></div>`;
}

/** Tombol pagination dari meta paginate() Laravel. */
export function renderPagination(container, meta, onPage) {
    container.innerHTML = '';
    if (!meta || meta.last_page <= 1) return;

    const makeButton = (label, page, disabled) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-ghost btn-sm';
        btn.textContent = label;
        btn.disabled = disabled;
        btn.addEventListener('click', () => onPage(page));
        return btn;
    };

    const info = document.createElement('span');
    info.className = 'muted';
    info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;

    container.append(
        makeButton('‹ Sebelumnya', meta.current_page - 1, meta.current_page <= 1),
        info,
        makeButton('Berikutnya ›', meta.current_page + 1, meta.current_page >= meta.last_page),
    );
}
