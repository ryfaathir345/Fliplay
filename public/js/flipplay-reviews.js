import { apiFetch, feedback, formatDate, refreshSession, renderCover } from './flipplay-client.js';
import { editorialArtwork } from './flipplay-artwork.js';

const root = document.querySelector('#reviews-page');
const contentId = Number(root.dataset.contentId);
const contentSlug = root.dataset.contentSlug;
const contentCategory = root.dataset.contentCategory;
const contentThumbnail = root.dataset.contentThumbnail;

const coverImg = document.querySelector('#reviews-cover-img');
const coverFallback = document.querySelector('#reviews-cover-fallback');
const avgScoreEl = document.querySelector('#reviews-avg-score');
const avgStarsEl = document.querySelector('#reviews-avg-stars');
const totalLabelEl = document.querySelector('#reviews-total-label');
const breakdownEl = document.querySelector('#reviews-breakdown');

const guestBox = document.querySelector('#page-review-guest');
const creatorNote = document.querySelector('#page-review-creator-note');
const form = document.querySelector('#page-review-form');
const formTitle = document.querySelector('#page-review-form-title');
const starsGroup = document.querySelector('#page-review-stars');
const starButtons = [...starsGroup.querySelectorAll('.star-btn')];
const ratingCaption = document.querySelector('#page-review-rating-caption');
const ratingInput = document.querySelector('#page-review-rating');
const commentInput = document.querySelector('#page-review-comment');
const commentHint = document.querySelector('#page-review-hint');
const submitButton = document.querySelector('#page-review-submit');
const cancelButton = document.querySelector('#page-review-cancel');
const formFeedback = document.querySelector('#page-review-feedback');

const ratingFilters = document.querySelector('#reviews-rating-filters');
const sortSelect = document.querySelector('#reviews-sort');
const emptyEl = document.querySelector('#page-reviews-empty');
const listEl = document.querySelector('#page-reviews-list');
const template = document.querySelector('#page-review-item-template');

const ratingLabels = {
    1: 'Kurang memuaskan',
    2: 'Kurang',
    3: 'Cukup',
    4: 'Bagus',
    5: 'Sangat bagus',
};

let currentUser = null;
let reviews = [];
let activeFilter = '';
let isEditing = false;
let busy = false;
let selectedRating = 5;
let hoveredRating = 0;

function initialsOf(name) {
    return (name ?? '').trim().split(/\s+/).slice(0, 2)
        .map((part) => Array.from(part)[0] ?? '').join('').toLocaleUpperCase('id') || 'U';
}

function createStarSvg(size, filled) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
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
    return svg;
}

function renderStarDisplay(container, rating, showScore = true) {
    const clamped = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    const stars = [];
    for (let index = 1; index <= 5; index++) {
        stars.push(createStarSvg(14, index <= clamped));
    }
    container.setAttribute('aria-label', `Rating ${clamped} dari 5 bintang`);
    if (showScore) {
        const score = document.createElement('span');
        score.className = 'review-score-num';
        score.textContent = `${clamped}/5`;
        container.replaceChildren(...stars, score);
    } else {
        container.replaceChildren(...stars);
    }
}

function renderStarPicker() {
    const displayValue = hoveredRating || selectedRating;
    ratingInput.value = String(selectedRating);
    ratingCaption.textContent = `${displayValue} / 5 · ${ratingLabels[displayValue] ?? ''}`;
    for (const button of starButtons) {
        const value = Number(button.dataset.star);
        const active = value <= displayValue;
        const checked = value === selectedRating;
        button.dataset.active = String(active);
        button.setAttribute('aria-checked', String(checked));
        button.tabIndex = checked ? 0 : -1;
    }
}

function setSelectedRating(value) {
    selectedRating = Math.max(1, Math.min(5, Number(value) || 5));
    renderStarPicker();
}

function setControlsDisabled(disabled) {
    for (const button of starButtons) {
        button.disabled = disabled;
    }
    commentInput.disabled = disabled;
    submitButton.disabled = disabled;
    cancelButton.disabled = disabled;
    for (const button of listEl.querySelectorAll('[data-edit-review], [data-delete-review]')) {
        button.disabled = disabled;
    }
}

function findOwnReview() {
    if (currentUser?.role !== 'user') {
        return null;
    }
    return reviews.find((entry) => entry.user?.id === currentUser.id) ?? null;
}

function renderSummary() {
    const total = reviews.length;
    if (total > 0) {
        const avg = reviews.reduce((sum, entry) => sum + Number(entry.rating ?? 0), 0) / total;
        avgScoreEl.textContent = avg.toFixed(1);
        renderStarDisplay(avgStarsEl, avg, false);
        totalLabelEl.textContent = `${total} ulasan`;
    } else {
        avgScoreEl.textContent = '—';
        renderStarDisplay(avgStarsEl, 0, false);
        totalLabelEl.textContent = 'Belum ada ulasan';
    }

    const rows = [5, 4, 3, 2, 1].map((star) => {
        const count = reviews.filter((entry) => Number(entry.rating) === star).length;
        const percent = total > 0 ? Math.round((count / total) * 100) : 0;
        const row = document.createElement('div');
        row.className = 'breakdown-row';

        const label = document.createElement('span');
        label.className = 'breakdown-label';
        label.textContent = `${star}★`;

        const track = document.createElement('span');
        track.className = 'breakdown-track';
        const fill = document.createElement('span');
        fill.className = 'breakdown-fill';
        fill.style.width = `${percent}%`;
        track.append(fill);

        const value = document.createElement('span');
        value.className = 'breakdown-count';
        value.textContent = String(count);

        row.append(label, track, value);
        return row;
    });
    breakdownEl.replaceChildren(...rows);
}

function renderComposer() {
    const ownReview = findOwnReview();
    if (!ownReview) {
        isEditing = false;
    }

    if (!currentUser) {
        guestBox.hidden = false;
        creatorNote.hidden = true;
        form.hidden = true;
        return;
    }

    if (currentUser.role !== 'user') {
        guestBox.hidden = true;
        creatorNote.hidden = false;
        form.hidden = true;
        return;
    }

    guestBox.hidden = true;
    creatorNote.hidden = true;

    const showForm = !ownReview || isEditing;
    form.hidden = !showForm;

    if (showForm) {
        if (ownReview && isEditing) {
            formTitle.textContent = 'Edit ulasan Anda';
            submitButton.textContent = 'Simpan perubahan';
            cancelButton.hidden = false;
        } else {
            formTitle.textContent = 'Tulis ulasan Anda';
            submitButton.textContent = 'Kirim ulasan';
            cancelButton.hidden = true;
        }
        renderStarPicker();
    }
}

function updateCommentCounter() {
    if (!commentHint) {
        return;
    }
    const length = commentInput.value.trim().length;
    commentHint.textContent = `${length} / 500 karakter · minimal 10 karakter`;
}

function openEditor(review) {
    isEditing = true;
    setSelectedRating(review.rating);
    commentInput.value = review.comment;
    updateCommentCounter();
    feedback(formFeedback);
    renderAll();
    commentInput.focus();
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function deleteReview(review) {
    if (busy || currentUser?.role !== 'user') {
        return;
    }

    busy = true;
    setControlsDisabled(true);
    feedback(formFeedback, 'Menghapus ulasan…');

    try {
        await apiFetch(`reviews/${review.id}`, {
            method: 'DELETE',
            authenticated: true,
        });
        reviews = reviews.filter((entry) => entry.id !== review.id);
        isEditing = false;
        setSelectedRating(5);
        commentInput.value = '';
        updateCommentCounter();
        renderAll();
        feedback(formFeedback, 'Ulasan Anda telah dihapus. Anda dapat menulis ulasan baru kapan saja.', 'success');
    } catch (error) {
        feedback(formFeedback, error.fields?.comment?.[0] ?? error.message, 'error');
    } finally {
        busy = false;
        setControlsDisabled(false);
    }
}

function renderList() {
    let items = reviews.filter((entry) => {
        if (!activeFilter) {
            return true;
        }
        if (activeFilter === 'replied') {
            return Boolean(entry.creator_reply);
        }
        return Number(entry.rating) === Number(activeFilter);
    });

    if (sortSelect.value === 'highest') {
        items = [...items].sort((a, b) => Number(b.rating) - Number(a.rating) || b.id - a.id);
    } else if (sortSelect.value === 'lowest') {
        items = [...items].sort((a, b) => Number(a.rating) - Number(b.rating) || b.id - a.id);
    }

    const nodes = items.map((entry) => {
        const row = template.content.firstElementChild.cloneNode(true);
        const isOwn = currentUser?.role === 'user' && entry.user?.id === currentUser.id;
        const authorName = entry.user?.name ?? 'Pengguna';

        row.dataset.own = String(isOwn);
        row.querySelector('[data-avatar]').textContent = initialsOf(authorName);
        row.querySelector('[data-author]').textContent = authorName;
        row.querySelector('[data-own-badge]').hidden = !isOwn;
        row.querySelector('[data-date]').textContent = formatDate(entry.created_at);
        renderStarDisplay(row.querySelector('[data-stars]'), entry.rating, true);
        row.querySelector('[data-comment]').textContent = entry.comment;

        const ownerActions = row.querySelector('[data-owner-actions]');
        if (isOwn) {
            ownerActions.hidden = false;
            const editBtn = row.querySelector('[data-edit-review]');
            const deleteBtn = row.querySelector('[data-delete-review]');
            editBtn.hidden = isEditing;
            editBtn.addEventListener('click', () => openEditor(entry));
            deleteBtn.addEventListener('click', () => deleteReview(entry));
        }

        const replyBox = row.querySelector('[data-reply-box]');
        if (entry.creator_reply) {
            replyBox.hidden = false;
            row.querySelector('[data-reply-date]').textContent = formatDate(entry.replied_at);
            row.querySelector('[data-reply-text]').textContent = entry.creator_reply;
        }
        return row;
    });

    listEl.replaceChildren(...nodes);

    if (!reviews.length) {
        feedback(emptyEl, 'Belum ada ulasan untuk judul ini. Jadilah yang pertama mengulas.');
    } else if (!items.length) {
        feedback(emptyEl, 'Tidak ada ulasan yang cocok dengan filter yang dipilih.');
    } else {
        feedback(emptyEl);
    }
}

function renderAll() {
    renderSummary();
    renderComposer();
    renderList();
}

for (const button of starButtons) {
    const value = Number(button.dataset.star);
    button.addEventListener('mouseenter', () => {
        if (busy) {
            return;
        }
        hoveredRating = value;
        renderStarPicker();
    });
    button.addEventListener('click', () => {
        if (busy) {
            return;
        }
        setSelectedRating(value);
    });
    button.addEventListener('keydown', (event) => {
        if (busy) {
            return;
        }
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
            next = Math.min(5, selectedRating + 1);
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
            next = Math.max(1, selectedRating - 1);
        }
        if (next !== null) {
            event.preventDefault();
            setSelectedRating(next);
            starButtons[next - 1]?.focus();
        }
    });
}

starsGroup.addEventListener('mouseleave', () => {
    hoveredRating = 0;
    renderStarPicker();
});

cancelButton.addEventListener('click', () => {
    if (busy) {
        return;
    }
    isEditing = false;
    hoveredRating = 0;
    feedback(formFeedback);
    renderAll();
});

commentInput.addEventListener('input', updateCommentCounter);

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || currentUser?.role !== 'user') {
        return;
    }

    const comment = commentInput.value.trim();
    if (comment.length < 10) {
        feedback(formFeedback, 'Isi ulasan minimal 10 karakter dan tidak boleh hanya berisi spasi.', 'error');
        commentInput.focus();
        return;
    }
    if (comment.length > 500) {
        feedback(formFeedback, 'Isi ulasan maksimal 500 karakter.', 'error');
        commentInput.focus();
        return;
    }

    const ownReview = findOwnReview();
    busy = true;
    setControlsDisabled(true);
    feedback(formFeedback, ownReview ? 'Memperbarui ulasan…' : 'Mengirim ulasan…');

    try {
        const result = ownReview
            ? await apiFetch(`reviews/${ownReview.id}`, {
                method: 'PATCH',
                body: { rating: selectedRating, comment },
                authenticated: true,
            })
            : await apiFetch(`contents/${contentId}/reviews`, {
                method: 'POST',
                body: { rating: selectedRating, comment },
                authenticated: true,
            });

        reviews = ownReview
            ? reviews.map((entry) => (entry.id === result.data.id ? result.data : entry))
            : [result.data, ...reviews];
        isEditing = false;
        hoveredRating = 0;
        renderAll();
        feedback(
            formFeedback,
            ownReview ? 'Perubahan ulasan tersimpan.' : 'Ulasan berhasil dikirim.',
            'success',
        );
    } catch (error) {
        feedback(formFeedback, error.fields?.comment?.[0] ?? error.message, 'error');
    } finally {
        busy = false;
        setControlsDisabled(false);
    }
});

ratingFilters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-rating-filter]');
    if (!button) {
        return;
    }
    activeFilter = button.dataset.ratingFilter;
    for (const candidate of ratingFilters.querySelectorAll('button[data-rating-filter]')) {
        const active = candidate === button;
        candidate.classList.toggle('active', active);
        candidate.setAttribute('aria-pressed', String(active));
    }
    renderList();
});

sortSelect.addEventListener('change', renderList);

async function init() {
    const artwork = contentThumbnail || editorialArtwork({ slug: contentSlug, category: { slug: contentCategory } }, 'poster');
    renderCover(coverImg, artwork, coverFallback);

    const [sessionResult, reviewsResult] = await Promise.allSettled([
        refreshSession(),
        apiFetch(`contents/${contentId}/reviews`),
    ]);

    if (sessionResult.status === 'fulfilled') {
        currentUser = sessionResult.value;
    }

    if (reviewsResult.status === 'fulfilled') {
        reviews = reviewsResult.value.data ?? [];
        renderAll();
    } else {
        totalLabelEl.textContent = '';
        feedback(formFeedback, `Gagal memuat ulasan. ${reviewsResult.reason?.message ?? ''}`, 'error');
    }
}

init();
