import { apiFetch, session } from './api.js';
import {
    TYPE_LABELS, auraClass, coverHtml, escapeHtml, renderNavigation, renderPagination,
    setButtonLoading, showAlert, showFlash,
} from './ui.js';

const listEl = document.querySelector('#media-list');
const statusEl = document.querySelector('#status-message');
const paginationEl = document.querySelector('#pagination');
const filterForm = document.querySelector('#filter-form');
const pageAlert = document.querySelector('#page-alert');

const collectionSection = document.querySelector('#collection-section');
const collectionList = document.querySelector('#collection-list');
const collectionStatus = document.querySelector('#collection-status');

let currentFilters = {};
let collectionIds = new Set();
let collectionReady = Promise.resolve();

/* ------------------------------------------------------------------ */
/* Katalog (public: GET /api/media)                                     */
/* ------------------------------------------------------------------ */
async function getMedia(page = 1) {
    statusEl.textContent = 'Memuat konten...';
    statusEl.className = 'status loading';
    listEl.setAttribute('aria-busy', 'true');
    listEl.innerHTML = '<div class="skeleton"></div>'.repeat(4);
    paginationEl.innerHTML = '';

    try {
        const params = new URLSearchParams({ page, ...currentFilters });
        const result = await apiFetch(`/media?${params}`);
        await collectionReady; // status tombol "+ Koleksi" butuh data koleksi

        statusEl.textContent = '';
        statusEl.className = 'status';

        if (result.data.length === 0) {
            listEl.innerHTML = '<p class="empty">Belum ada konten yang cocok.</p>';
            return;
        }

        listEl.innerHTML = result.data.map(renderMediaCard).join('');
        renderPagination(paginationEl, result.meta, getMedia);
    } catch (error) {
        listEl.innerHTML = '';
        statusEl.textContent = `Gagal memuat konten: ${error.message}`;
        statusEl.className = 'status error';
    } finally {
        listEl.removeAttribute('aria-busy');
    }
}

function renderMediaCard(media) {
    const inCollection = collectionIds.has(media.id);
    const collectButton = session.isLoggedIn()
        ? `<button type="button" class="btn btn-sm ${inCollection ? 'btn-ghost' : 'btn-primary'}"
                data-collect="${media.id}" ${inCollection ? 'disabled' : ''}>
                ${inCollection ? '✓ Di koleksi' : '+ Koleksi'}
           </button>`
        : '';

    return `
        <article class="media-card">
            ${coverHtml(media)}
            <div class="media-body">
                <div class="media-meta">
                    <span class="badge">${escapeHtml(TYPE_LABELS[media.type] ?? media.type)}</span>
                    <span class="rating">★ ${media.rating ?? '-'}</span>
                </div>
                <h3>${escapeHtml(media.title)}</h3>
                <p class="muted">${escapeHtml(media.genre)} · ${escapeHtml(media.year)}</p>
                <div class="media-foot">
                    <span class="aura ${auraClass(media.aura)}">${escapeHtml(media.aura)}</span>
                    ${collectButton}
                </div>
            </div>
        </article>`;
}

filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(filterForm);
    currentFilters = {};
    for (const [key, value] of formData) {
        if (value.trim()) currentFilters[key] = value.trim();
    }
    getMedia(1);
});

/* ------------------------------------------------------------------ */
/* Koleksi (protected: /api/users/{id}/collection)                      */
/* ------------------------------------------------------------------ */
async function getCollection() {
    const user = session.user;
    if (!session.isLoggedIn() || !user) return;

    collectionSection.classList.remove('hidden');
    collectionStatus.textContent = 'Memuat koleksi...';
    collectionStatus.className = 'status loading';

    try {
        const result = await apiFetch(`/users/${user.id}/collection`);
        const items = result.data.media ?? [];
        collectionIds = new Set(items.map((m) => m.id));

        collectionStatus.textContent = items.length ? '' : 'Koleksimu masih kosong. Tekan "+ Koleksi" pada konten di atas.';
        collectionStatus.className = 'status';
        collectionList.innerHTML = items.map((media) => `
            <li>
                ${coverHtml(media, 'cover-thumb')}
                <div>
                    <strong>${escapeHtml(media.title)}</strong>
                    <span class="muted">${escapeHtml(TYPE_LABELS[media.type] ?? media.type)} · ${escapeHtml(media.aura)}</span>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-uncollect="${media.id}">Hapus</button>
            </li>`).join('');
    } catch (error) {
        collectionStatus.textContent = `Gagal memuat koleksi: ${error.message}`;
        collectionStatus.className = 'status error';
    }
}

async function addToCollection(button, mediaId) {
    setButtonLoading(button, true, 'Menambah...');
    try {
        await apiFetch(`/users/${session.user.id}/collection`, {
            method: 'POST',
            body: { media_id: mediaId },
        });
        showAlert(pageAlert, 'Konten ditambahkan ke koleksi.', 'success');
        collectionIds.add(mediaId);
        button.textContent = '✓ Di koleksi';
        button.dataset.label = '✓ Di koleksi';
        button.classList.replace('btn-primary', 'btn-ghost');
        await getCollection();
        button.disabled = true;
    } catch (error) {
        // 401 sudah ditangani apiFetch (redirect ke login); 403/409/lainnya tampil sebagai pesan
        if (error.status === 409) {
            showAlert(pageAlert, 'Konten ini sudah ada di koleksimu.', 'info');
        } else {
            showAlert(pageAlert, error.message, 'error');
        }
        setButtonLoading(button, false);
    }
}

async function removeFromCollection(button, mediaId) {
    setButtonLoading(button, true, 'Menghapus...');
    try {
        await apiFetch(`/users/${session.user.id}/collection/${mediaId}`, { method: 'DELETE' });
        showAlert(pageAlert, 'Konten dihapus dari koleksi.', 'success');
        await getCollection();
        // refresh tombol "+ Koleksi" di katalog
        const cardButton = listEl.querySelector(`[data-collect="${mediaId}"]`);
        if (cardButton) {
            cardButton.disabled = false;
            cardButton.textContent = '+ Koleksi';
            cardButton.dataset.label = '+ Koleksi';
            cardButton.classList.replace('btn-ghost', 'btn-primary');
        }
    } catch (error) {
        showAlert(pageAlert, error.message, 'error');
        setButtonLoading(button, false);
    }
}

document.addEventListener('click', (event) => {
    const collectBtn = event.target.closest('[data-collect]');
    if (collectBtn) return addToCollection(collectBtn, Number(collectBtn.dataset.collect));

    const uncollectBtn = event.target.closest('[data-uncollect]');
    if (uncollectBtn) return removeFromCollection(uncollectBtn, Number(uncollectBtn.dataset.uncollect));
});

/* ------------------------------------------------------------------ */
renderNavigation();
showFlash(pageAlert);
// Katalog & koleksi diminta paralel
collectionReady = getCollection();
getMedia();
