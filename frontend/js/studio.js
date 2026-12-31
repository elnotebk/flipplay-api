import { apiFetch, session, setFlash } from './api.js';
import {
    TYPE_LABELS, auraClass, clearFieldErrors, coverHtml, escapeHtml, hideAlert, renderNavigation,
    renderPagination, setButtonLoading, showAlert, showFieldErrors,
} from './ui.js';

/* ------------------------------------------------------------------ */
/* Route guard: tanpa login atau role selain creator -> ke login       */
/* ------------------------------------------------------------------ */
function passesGuard() {
    if (!session.isLoggedIn()) {
        setFlash('Silakan login sebagai creator untuk membuka Creator Studio.', 'error');
        window.location.replace('login.html');
        return false;
    }
    if (session.role !== 'creator') {
        setFlash('Creator Studio hanya bisa diakses akun creator. Silakan login dengan akun creator.', 'error');
        window.location.replace('login.html');
        return false;
    }
    return true;
}

const main = document.querySelector('#studio-main');
const pageAlert = document.querySelector('#page-alert');
const form = document.querySelector('#media-form');
const submitBtn = form.querySelector('button[type="submit"]');
const formTitle = document.querySelector('#form-title');
const cancelEditBtn = document.querySelector('#cancel-edit');
const coverInput = document.querySelector('#cover');
const coverPreview = document.querySelector('#cover-preview');
const listEl = document.querySelector('#studio-list');
const statusEl = document.querySelector('#status-message');
const paginationEl = document.querySelector('#pagination');
const countEl = document.querySelector('#media-count');

let editingId = null;
let currentPage = 1;
const mediaById = new Map();

/* ------------------------------------------------------------------ */
/* Daftar konten (GET /api/studio/media, role:creator)                 */
/* ------------------------------------------------------------------ */
async function loadMedia(page = currentPage) {
    currentPage = page;
    statusEl.textContent = 'Memuat konten...';
    statusEl.className = 'status loading';
    listEl.setAttribute('aria-busy', 'true');

    try {
        const result = await apiFetch(`/studio/media?page=${page}`);

        // Halaman jadi kosong (mis. item terakhir dihapus) -> mundur satu halaman
        if (result.data.length === 0 && page > 1) return loadMedia(page - 1);

        mediaById.clear();
        result.data.forEach((m) => mediaById.set(m.id, m));

        statusEl.textContent = result.data.length ? '' : 'Belum ada konten. Tambahkan lewat form di samping.';
        statusEl.className = 'status';
        countEl.textContent = `${result.meta.total} konten`;
        listEl.innerHTML = result.data.map(renderRow).join('');
        renderPagination(paginationEl, result.meta, loadMedia);
    } catch (error) {
        listEl.innerHTML = '';
        if (error.status === 403) {
            // role di localStorage dimanipulasi, backend tetap menolak
            form.querySelectorAll('input, select, button').forEach((el) => (el.disabled = true));
            statusEl.textContent = 'Akses ditolak (403): akun ini bukan creator.';
        } else {
            statusEl.textContent = `Gagal memuat konten: ${error.message}`;
        }
        statusEl.className = 'status error';
    } finally {
        listEl.removeAttribute('aria-busy');
    }
}

function renderRow(media) {
    const isPublished = media.status === 'published';
    const fileLink = media.cover_url
        ? `<a href="${escapeHtml(media.cover_url)}" target="_blank" rel="noopener">Lihat file cover ↗</a>`
        : '<span class="muted">Tanpa cover</span>';

    return `
        <li class="${editingId === media.id ? 'editing' : ''}">
            ${coverHtml(media, 'cover-thumb')}
            <div class="row-info">
                <strong>${escapeHtml(media.title)}</strong>
                <span class="muted">${escapeHtml(TYPE_LABELS[media.type] ?? media.type)} · ${escapeHtml(media.genre)} · ${escapeHtml(media.year)}</span>
                <span><span class="aura ${auraClass(media.aura)}">${escapeHtml(media.aura)}</span>
                    <span class="pub-status pub-${isPublished ? 'published' : 'draft'}">${isPublished ? 'Published' : 'Draft'}</span> ${fileLink}</span>
            </div>
            <div class="row-actions">
                <button type="button" class="btn btn-sm ${isPublished ? 'btn-ghost' : 'btn-primary'}"
                    data-status-id="${media.id}" data-next-status="${isPublished ? 'draft' : 'published'}">
                    ${isPublished ? 'Jadikan draft' : 'Publikasikan'}
                </button>
                <button type="button" class="btn btn-ghost btn-sm" data-edit="${media.id}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${media.id}">Hapus</button>
            </div>
        </li>`;
}

/* ------------------------------------------------------------------ */
/* Tambah (POST) & ubah (POST + _method=PATCH) dengan FormData          */
/* ------------------------------------------------------------------ */
function buildFormData() {
    const formData = new FormData(form);

    // Field opsional yang kosong tidak dikirim agar tidak gagal validasi numeric/image
    if (!formData.get('rating')) formData.delete('rating');
    const cover = formData.get('cover');
    if (!(cover instanceof File) || cover.size === 0) formData.delete('cover');

    return formData;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(form);
    hideAlert(pageAlert);
    setButtonLoading(submitBtn, true, editingId ? 'Menyimpan perubahan...' : 'Mengunggah...');

    const formData = buildFormData();
    const isEdit = editingId !== null;

    try {
        let result;
        if (isEdit) {
            // PHP tidak mem-parsing multipart untuk PATCH -> kirim POST + method spoofing
            formData.append('_method', 'PATCH');
            result = await apiFetch(`/studio/media/${editingId}`, { method: 'POST', body: formData });
        } else {
            result = await apiFetch('/studio/media', { method: 'POST', body: formData });
        }

        const media = result.data;
        const fileInfo = media.cover_url ? ` File cover tersedia di: ${media.cover_url}` : '';
        showAlert(
            pageAlert,
            `${isEdit ? 'Perubahan disimpan' : 'Konten disimpan sebagai draft'}: "${media.title}".${fileInfo}`,
            'success',
        );

        resetForm();
        await loadMedia(isEdit ? currentPage : 1);
    } catch (error) {
        if (error.status === 422) {
            showFieldErrors(form, error.errors);
            showAlert(pageAlert, 'Data belum valid, periksa pesan di bawah setiap field.', 'error');
        } else if (error.status === 403) {
            showAlert(pageAlert, 'Akses ditolak (403): hanya creator yang boleh mengelola konten.', 'error');
        } else if (error.status === 404) {
            showAlert(pageAlert, 'Konten tidak ditemukan, mungkin sudah dihapus.', 'error');
            resetForm();
            loadMedia();
        } else {
            showAlert(pageAlert, `Gagal menyimpan: ${error.message}`, 'error');
        }
    } finally {
        setButtonLoading(submitBtn, false);
        submitBtn.textContent = editingId ? 'Simpan perubahan' : 'Simpan';
    }
});

function startEdit(id) {
    const media = mediaById.get(id);
    if (!media) return;

    editingId = id;
    clearFieldErrors(form);
    hideAlert(pageAlert);
    form.title.value = media.title;
    form.type.value = media.type;
    form.genre.value = media.genre;
    form.year.value = media.year;
    form.aura.value = media.aura;
    form.rating.value = media.rating ?? '';
    coverInput.value = '';

    formTitle.textContent = `Edit: ${media.title}`;
    submitBtn.textContent = 'Simpan perubahan';
    cancelEditBtn.classList.remove('hidden');
    showCoverPreview(media.cover_url, 'Cover saat ini (biarkan kosong untuk mempertahankan)');

    listEl.querySelectorAll('li').forEach((li) => li.classList.remove('editing'));
    listEl.querySelector(`[data-edit="${id}"]`)?.closest('li')?.classList.add('editing');
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetForm() {
    editingId = null;
    form.reset();
    clearFieldErrors(form);
    formTitle.textContent = 'Tambah Konten';
    submitBtn.textContent = 'Simpan';
    cancelEditBtn.classList.add('hidden');
    showCoverPreview(null);
    listEl.querySelectorAll('li.editing').forEach((li) => li.classList.remove('editing'));
}

cancelEditBtn.addEventListener('click', resetForm);

/* Preview cover sebelum diunggah */
function showCoverPreview(url, caption = 'Preview cover') {
    if (!url) {
        coverPreview.classList.add('hidden');
        coverPreview.innerHTML = '';
        return;
    }
    coverPreview.classList.remove('hidden');
    coverPreview.innerHTML = `<img src="${escapeHtml(url)}" alt="Preview cover"><span class="muted">${escapeHtml(caption)}</span>`;
}

coverInput.addEventListener('change', () => {
    const file = coverInput.files[0];
    if (file) {
        showCoverPreview(URL.createObjectURL(file), `${file.name} · ${(file.size / 1024).toFixed(0)} KB`);
    } else {
        const current = editingId ? mediaById.get(editingId)?.cover_url : null;
        showCoverPreview(current, 'Cover saat ini');
    }
});

/* ------------------------------------------------------------------ */
/* Hapus (DELETE /api/studio/media/{id}) dengan konfirmasi             */
/* ------------------------------------------------------------------ */
async function deleteMedia(button, id) {
    const media = mediaById.get(id);
    const confirmed = confirm(`Yakin ingin menghapus "${media?.title ?? 'konten ini'}"? Tindakan ini tidak bisa dibatalkan.`);
    if (!confirmed) return;

    setButtonLoading(button, true, 'Menghapus...');
    try {
        await apiFetch(`/studio/media/${id}`, { method: 'DELETE' });
        showAlert(pageAlert, `Konten "${media?.title ?? id}" berhasil dihapus.`, 'success');
        if (editingId === id) resetForm();
        await loadMedia();
    } catch (error) {
        if (error.status === 403) {
            showAlert(pageAlert, 'Akses ditolak (403): kamu tidak punya izin menghapus konten.', 'error');
        } else if (error.status === 404) {
            showAlert(pageAlert, 'Konten tidak ditemukan, mungkin sudah terhapus sebelumnya.', 'error');
            loadMedia();
        } else {
            showAlert(pageAlert, `Gagal menghapus: ${error.message}`, 'error');
        }
        setButtonLoading(button, false);
    }
}

/* ------------------------------------------------------------------ */
/* Ubah status publikasi (PATCH /api/studio/media/{id}/status)         */
/* ------------------------------------------------------------------ */
async function changeStatus(button, id, status) {
    setButtonLoading(button, true, 'Memproses...');
    try {
        const { data } = await apiFetch(`/studio/media/${id}/status`, { method: 'PATCH', body: { status } });
        showAlert(
            pageAlert,
            data.status === 'published'
                ? `"${data.title}" dipublikasikan dan sekarang tampil di katalog.`
                : `"${data.title}" dijadikan draft dan tidak lagi tampil di katalog.`,
            'success',
        );
        await loadMedia();
    } catch (error) {
        showAlert(pageAlert, `Gagal mengubah status: ${error.message}`, 'error');
        setButtonLoading(button, false);
    }
}

listEl.addEventListener('click', (event) => {
    const statusBtn = event.target.closest('[data-status-id]');
    if (statusBtn) return changeStatus(statusBtn, Number(statusBtn.dataset.statusId), statusBtn.dataset.nextStatus);

    const editBtn = event.target.closest('[data-edit]');
    if (editBtn) return startEdit(Number(editBtn.dataset.edit));

    const deleteBtn = event.target.closest('[data-delete]');
    if (deleteBtn) return deleteMedia(deleteBtn, Number(deleteBtn.dataset.delete));
});

/* ------------------------------------------------------------------ */
if (passesGuard()) {
    main.hidden = false;
    renderNavigation();
    loadMedia(1);
}
