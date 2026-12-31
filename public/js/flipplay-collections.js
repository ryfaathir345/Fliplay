import {
    apiFetch,
    collectionStatusLabels,
    feedback,
    goToLogin,
    refreshSession,
    renderCover,
} from './flipplay-client.js';
import { editorialArtwork } from './flipplay-artwork.js';

const access = document.querySelector('#collections-access');
const retry = document.querySelector('#collections-retry');
const container = document.querySelector('#collections-content');
const statusFilters = document.querySelector('#collection-status-filters');
const count = document.querySelector('#collections-count');
const listFeedback = document.querySelector('#collections-feedback');
const list = document.querySelector('#collections-list');
const template = document.querySelector('#collection-item-template');

let collections = [];
let activeStatus = '';

function renderCollections() {
    const filtered = activeStatus
        ? collections.filter((entry) => entry.status === activeStatus)
        : collections;

    count.textContent = `${filtered.length} judul`;

    const rows = filtered.map((entry) => {
        const row = template.content.firstElementChild.cloneNode(true);
        const content = entry.content ?? {};
        const statusId = `collection-status-${entry.id}`;
        const progressId = `collection-progress-${entry.id}`;

        row.querySelector('[data-category]').textContent = content.category?.name ?? 'Konten';
        row.querySelector('[data-rating]').textContent = `★ ${Number(content.rating ?? 0).toFixed(2)}`;
        row.querySelector('[data-title]').textContent = content.title ?? 'Tanpa judul';
        const creatorParts = [content.creator_name, content.release_year].filter(Boolean);
        row.querySelector('[data-creator]').textContent = creatorParts.join(' · ') || 'FlipPlay';

        const coverImage = row.querySelector('img');
        const coverFallback = row.querySelector('.collection-cover span');
        const artwork = content.thumbnail_url || editorialArtwork(content);
        renderCover(coverImage, artwork, coverFallback);

        const form = row.querySelector('form');
        const statusSelect = form.elements.status;
        const progressInput = form.elements.progress;
        const statusLabel = row.querySelector('[data-status-label]');
        const progressLabel = row.querySelector('[data-progress-label]');
        const totalEl = row.querySelector('[data-total]');
        const saveButton = row.querySelector('[data-save]');
        const removeButton = row.querySelector('[data-remove]');
        const itemFeedback = row.querySelector('[data-item-feedback]');

        statusSelect.id = statusId;
        statusLabel.setAttribute('for', statusId);
        progressInput.id = progressId;
        progressLabel.setAttribute('for', progressId);

        statusSelect.value = entry.status;
        progressInput.value = String(entry.progress ?? 0);
        totalEl.textContent = content.total_episodes_or_chapters ? `/ ${content.total_episodes_or_chapters}` : '';

        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            const parsedProgress = Number.parseInt(progressInput.value, 10);
            const progress = Number.isNaN(parsedProgress) ? 0 : parsedProgress;
            if (progress < 0) {
                feedback(itemFeedback, 'Progres tidak boleh bernilai negatif.', 'error');
                progressInput.focus();
                return;
            }

            statusSelect.disabled = true;
            progressInput.disabled = true;
            saveButton.disabled = true;
            removeButton.disabled = true;
            feedback(itemFeedback, 'Menyimpan…');

            try {
                const { data } = await apiFetch(`collections/${entry.id}`, {
                    method: 'PATCH',
                    body: { status: statusSelect.value, progress },
                    authenticated: true,
                });
                collections = collections.map((item) => (item.id === data.id ? data : item));
                if (activeStatus && data.status !== activeStatus) {
                    renderCollections();
                    feedback(
                        listFeedback,
                        `Status "${content.title}" diubah menjadi ${collectionStatusLabels[data.status] ?? data.status}.`,
                        'success',
                    );
                } else {
                    feedback(itemFeedback, 'Perubahan tersimpan.', 'success');
                }
            } catch (error) {
                feedback(itemFeedback, error.message, 'error');
            } finally {
                statusSelect.disabled = false;
                progressInput.disabled = false;
                saveButton.disabled = false;
                removeButton.disabled = false;
            }
        });

        removeButton.addEventListener('click', async () => {
            statusSelect.disabled = true;
            progressInput.disabled = true;
            saveButton.disabled = true;
            removeButton.disabled = true;
            feedback(itemFeedback, 'Menghapus…');

            try {
                await apiFetch(`collections/${entry.id}`, {
                    method: 'DELETE',
                    authenticated: true,
                });
                collections = collections.filter((item) => item.id !== entry.id);
                renderCollections();
                feedback(listFeedback, `"${content.title}" dihapus dari koleksi Anda.`, 'success');
            } catch (error) {
                feedback(itemFeedback, error.message, 'error');
                statusSelect.disabled = false;
                progressInput.disabled = false;
                saveButton.disabled = false;
                removeButton.disabled = false;
            }
        });

        return row;
    });

    list.replaceChildren(...rows);

    if (!collections.length) {
        feedback(listFeedback, 'Koleksi Anda masih kosong. Buka katalog dan pilih judul untuk menambahkannya ke koleksi.');
    } else if (!filtered.length) {
        const label = collectionStatusLabels[activeStatus] ?? activeStatus;
        feedback(listFeedback, `Belum ada judul dengan status "${label}".`);
    } else {
        feedback(listFeedback);
    }
}

statusFilters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-status]');
    if (!button) {
        return;
    }
    activeStatus = button.dataset.status;
    for (const candidate of statusFilters.querySelectorAll('button[data-status]')) {
        const isSelected = candidate === button;
        candidate.classList.toggle('active', isSelected);
        candidate.setAttribute('aria-pressed', String(isSelected));
    }
    renderCollections();
});

async function openCollections() {
    retry.hidden = true;
    feedback(access, 'Memeriksa akses…');
    try {
        const user = await refreshSession({ required: true });
        if (user?.role !== 'user') {
            goToLogin('collection-forbidden');
            return;
        }

        feedback(access, 'Memuat koleksi pribadi…');
        const result = await apiFetch('collections', { authenticated: true });
        collections = result.data;
        renderCollections();
        feedback(access);
        container.hidden = false;
    } catch (error) {
        if (error.status === 401) {
            return;
        }
        if (error.status === 403) {
            goToLogin('collection-forbidden');
            return;
        }
        feedback(access, error.message, 'error');
        retry.hidden = false;
    }
}

retry.addEventListener('click', openCollections);
openCollections();
