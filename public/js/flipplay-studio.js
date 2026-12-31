import { apiFetch, feedback, formatDate, goToLogin, refreshSession, renderCover, showFieldErrors } from './flipplay-client.js';
import { editorialArtwork } from './flipplay-artwork.js';

const endpoint = 'creator-studio/contents';
const access = document.querySelector('#studio-access');
const retry = document.querySelector('#studio-retry');
const studio = document.querySelector('#studio-content');
const form = document.querySelector('#content-form');
const formTitle = document.querySelector('#form-title');
const formFeedback = document.querySelector('#form-feedback');
const submit = form.querySelector('[type="submit"]');
const newContent = document.querySelector('#new-content');
const cancelEdit = document.querySelector('#cancel-edit');
const thumbnailHelp = document.querySelector('#studio-thumbnail-help');
const coverPreview = document.querySelector('#studio-cover-preview');
const coverInput = form.elements.thumbnail;
const list = document.querySelector('#studio-list');
const listFeedback = document.querySelector('#studio-list-feedback');
const itemTemplate = document.querySelector('#studio-item');
const reviewsList = document.querySelector('#studio-reviews-list');
const reviewsFeedback = document.querySelector('#studio-reviews-feedback');
const reviewsCount = document.querySelector('#studio-reviews-count');
const reviewFilters = document.querySelector('#studio-review-filters');
const reviewItemTemplate = document.querySelector('#studio-review-item');
const categorySelect = form.elements.category_id;
const coverInstructions = thumbnailHelp.textContent;
let contents = [];
let reviews = [];
let reviewFilter = '';
let editingId = null;
let coverObjectUrl = '';
let savedCover = '';

function previewCover() {
    if (coverObjectUrl) {
        URL.revokeObjectURL(coverObjectUrl);
        coverObjectUrl = '';
    }

    const file = coverInput.files[0];
    if (file) {
        if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 10 * 1024 * 1024) {
            coverObjectUrl = URL.createObjectURL(file);
        }
        coverPreview.onload = () => { coverPreview.hidden = false; };
        coverPreview.hidden = true;
        if (coverObjectUrl) {
            coverPreview.src = coverObjectUrl;
        } else {
            coverPreview.removeAttribute('src');
        }
        return;
    }

    renderCover(coverPreview, savedCover);
}

function resetEditor() {
    editingId = null;
    savedCover = '';
    form.reset();
    previewCover();
    showFieldErrors(form);
    formTitle.textContent = 'Tambah konten';
    submit.textContent = 'Simpan konten';
    thumbnailHelp.textContent = coverInstructions;
    cancelEdit.hidden = true;
}

function editContent(item) {
    resetEditor();
    editingId = item.id;
    const fields = ['title', 'creator_name', 'genre', 'synopsis', 'release_year', 'total_episodes_or_chapters', 'rating', 'status'];
    for (const field of fields) {
        form.elements[field].value = item[field] ?? '';
    }
    categorySelect.value = item.category?.id ?? '';
    form.elements.is_published.checked = Boolean(item.is_published);
    formTitle.textContent = 'Edit konten';
    submit.textContent = 'Simpan perubahan';
    if (item.thumbnail_url) {
        savedCover = item.thumbnail_url;
        previewCover();
        thumbnailHelp.textContent = `Pilih file baru untuk mengganti cover. ${coverInstructions}`;
    }
    cancelEdit.hidden = false;
    feedback(formFeedback);
    form.elements.namedItem('title').focus();
}

function renderList() {
    const rows = contents.map((item) => {
        const row = itemTemplate.content.firstElementChild.cloneNode(true);
        row.querySelector('[data-title]').textContent = item.title;
        row.querySelector('[data-category]').textContent = item.category?.name ?? 'Konten';
        const publication = row.querySelector('[data-publication]');
        publication.textContent = item.is_published ? 'Terbit' : 'Draf';
        publication.dataset.state = item.is_published ? 'published' : 'draft';
        renderCover(row.querySelector('img'), item.thumbnail_url || editorialArtwork(item), row.querySelector('.studio-cover span'));
        const edit = row.querySelector('button');
        edit.setAttribute('aria-label', `Edit ${item.title}`);
        edit.addEventListener('click', () => editContent(item));
        return row;
    });
    list.replaceChildren(...rows);
    feedback(listFeedback, contents.length ? '' : 'Belum ada konten. Tambahkan konten pertama lewat formulir.');
}

function renderStudioStars(container, rating) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const clamped = Math.max(0, Math.min(5, Number(rating) || 0));
    const stars = [];
    for (let index = 1; index <= 5; index++) {
        const svg = document.createElementNS(svgNS, 'svg');
        const filled = index <= clamped;
        svg.setAttribute('width', '14');
        svg.setAttribute('height', '14');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', filled ? 'currentColor' : 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.8');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.classList.add('review-star-icon', filled ? 'is-filled' : 'is-empty');
        const polygon = document.createElementNS(svgNS, 'polygon');
        polygon.setAttribute('points', '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2');
        svg.append(polygon);
        stars.push(svg);
    }
    const score = document.createElement('span');
    score.className = 'review-score-num';
    score.textContent = `${clamped}/5`;
    container.className = 'review-stars-display';
    container.setAttribute('aria-label', `Rating ${clamped} dari 5 bintang`);
    container.replaceChildren(...stars, score);
}

function renderReviews() {
    const filtered = reviews.filter((entry) => {
        if (reviewFilter === 'replied') {
            return Boolean(entry.creator_reply);
        }
        if (reviewFilter === 'unreplied') {
            return !entry.creator_reply;
        }
        return true;
    });

    reviewsCount.textContent = `${filtered.length} ulasan`;

    const rows = filtered.map((entry) => {
        const row = reviewItemTemplate.content.firstElementChild.cloneNode(true);
        const replied = Boolean(entry.creator_reply);
        const replyFieldId = `studio-reply-${entry.id}`;

        row.querySelector('[data-review-content]').textContent = entry.content?.title ?? 'Konten';
        row.querySelector('[data-review-author]').textContent = entry.user?.name ?? 'Pengguna';
        renderStudioStars(row.querySelector('[data-review-rating]'), entry.rating);
        row.querySelector('[data-review-date]').textContent = formatDate(entry.created_at);
        row.querySelector('[data-review-comment]').textContent = entry.comment;

        const statusBadge = row.querySelector('[data-review-status]');
        statusBadge.textContent = replied ? 'Sudah dibalas' : 'Belum dibalas';
        statusBadge.dataset.state = replied ? 'published' : 'draft';

        const replyForm = row.querySelector('form');
        const replyTextarea = replyForm.elements.creator_reply;
        const replyLabel = row.querySelector('[data-reply-label]');
        const replySubmit = row.querySelector('[data-reply-submit]');
        const repliedAtEl = row.querySelector('[data-replied-at]');
        const replyFeedback = row.querySelector('[data-reply-feedback]');

        replyTextarea.id = replyFieldId;
        replyLabel.setAttribute('for', replyFieldId);
        replyTextarea.value = entry.creator_reply ?? '';
        replySubmit.textContent = replied ? 'Perbarui balasan' : 'Kirim balasan';

        if (replied && entry.replied_at) {
            repliedAtEl.textContent = `Dibalas ${formatDate(entry.replied_at)}`;
            repliedAtEl.hidden = false;
        }

        replyForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const replyText = replyTextarea.value.trim();
            if (replyText.length < 2) {
                feedback(replyFeedback, 'Balasan minimal 2 karakter.', 'error');
                replyTextarea.focus();
                return;
            }

            replyTextarea.disabled = true;
            replySubmit.disabled = true;
            feedback(replyFeedback, 'Menyimpan balasan…');

            try {
                const { data } = await apiFetch(`creator-studio/reviews/${entry.id}/reply`, {
                    method: 'PATCH',
                    body: { creator_reply: replyText },
                    authenticated: true,
                });
                reviews = reviews.map((item) => (item.id === data.id ? data : item));
                if (reviewFilter === 'unreplied') {
                    renderReviews();
                    feedback(reviewsFeedback, `Balasan untuk ulasan ${data.user?.name ?? 'pengguna'} tersimpan.`, 'success');
                } else {
                    statusBadge.textContent = 'Sudah dibalas';
                    statusBadge.dataset.state = 'published';
                    replySubmit.textContent = 'Perbarui balasan';
                    if (data.replied_at) {
                        repliedAtEl.textContent = `Dibalas ${formatDate(data.replied_at)}`;
                        repliedAtEl.hidden = false;
                    }
                    feedback(replyFeedback, 'Balasan kreator berhasil disimpan.', 'success');
                }
            } catch (error) {
                feedback(replyFeedback, error.message, 'error');
            } finally {
                replyTextarea.disabled = false;
                replySubmit.disabled = false;
            }
        });

        return row;
    });

    reviewsList.replaceChildren(...rows);

    if (!reviews.length) {
        feedback(reviewsFeedback, 'Belum ada ulasan masuk untuk konten Anda.');
    } else if (!filtered.length) {
        feedback(
            reviewsFeedback,
            reviewFilter === 'unreplied' ? 'Semua ulasan sudah dibalas.' : 'Belum ada ulasan yang dibalas.',
        );
    } else {
        feedback(reviewsFeedback);
    }
}

reviewFilters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-review-filter]');
    if (!button) {
        return;
    }
    reviewFilter = button.dataset.reviewFilter;
    for (const candidate of reviewFilters.querySelectorAll('button[data-review-filter]')) {
        const active = candidate === button;
        candidate.classList.toggle('active', active);
        candidate.setAttribute('aria-pressed', String(active));
    }
    renderReviews();
});

async function openStudio() {
    retry.hidden = true;
    feedback(access, 'Memeriksa akses…');
    try {
        const user = await refreshSession({ required: true });
        if (user?.role !== 'creator') {
            goToLogin('forbidden', { returnToStudio: true });
            return;
        }

        feedback(access, 'Memuat konten, ulasan, dan kategori…');
        const [studioContents, studioReviews, categories] = await Promise.all([
            apiFetch(endpoint, { authenticated: true }),
            apiFetch('creator-studio/reviews', { authenticated: true }),
            apiFetch('categories'),
        ]);
        for (const item of categories.data) {
            categorySelect.add(new Option(item.name, item.id));
        }
        contents = studioContents.data;
        reviews = studioReviews.data;
        renderList();
        renderReviews();
        feedback(access);
        studio.hidden = false;
    } catch (error) {
        if (error.status === 401) {
            return;
        }
        if (error.status === 403) {
            goToLogin('forbidden', { returnToStudio: true });
            return;
        }
        feedback(access, error.message, 'error');
        retry.hidden = false;
    }
}

newContent.addEventListener('click', () => {
    if (editingId !== null) {
        resetEditor();
        feedback(formFeedback);
    }
    form.elements.namedItem('title').focus();
});
coverInput.addEventListener('change', previewCover);

cancelEdit.addEventListener('click', () => {
    resetEditor();
    feedback(formFeedback);
    form.elements.namedItem('title').focus();
});

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) {
        return;
    }

    const body = new FormData(form);
    const isEditing = editingId !== null;
    const target = isEditing ? `${endpoint}/${editingId}` : endpoint;
    if (isEditing) {
        body.set('_method', 'PATCH');
    }
    if (!form.elements.thumbnail.files.length) {
        body.delete('thumbnail');
    }
    body.set('is_published', form.elements.is_published.checked ? '1' : '0');

    showFieldErrors(form);
    submit.disabled = true;
    newContent.disabled = true;
    cancelEdit.disabled = true;
    form.querySelector('fieldset').disabled = true;
    const editButtons = list.querySelectorAll('button');
    editButtons.forEach((button) => { button.disabled = true; });
    feedback(formFeedback, 'Menyimpan konten…');

    let firstInvalidField;
    try {
        const { data } = await apiFetch(target, { method: 'POST', body, authenticated: true });
        contents = isEditing ? contents.map((item) => item.id === data.id ? data : item) : [data, ...contents];
        renderList();
        resetEditor();
        feedback(formFeedback, isEditing ? 'Perubahan konten tersimpan.' : 'Konten baru berhasil disimpan.', 'success');
    } catch (error) {
        feedback(formFeedback, error.message, 'error');
        firstInvalidField = showFieldErrors(form, error.fields);
    } finally {
        submit.disabled = false;
        newContent.disabled = false;
        cancelEdit.disabled = false;
        form.querySelector('fieldset').disabled = false;
        editButtons.forEach((button) => { button.disabled = false; });
        firstInvalidField?.focus();
    }
});

retry.addEventListener('click', openStudio);
openStudio();
