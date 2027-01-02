import { apiFetch, feedback, formatDate, refreshSession, renderCover, statusLabels } from './flipplay-client.js';
import { editorialArtwork } from './flipplay-artwork.js';

const featuredSlugs = ['gundala-putra-petir', 'interstellar', 'frieren-beyond-journeys-end'];
const genreFilters = document.querySelector('#genre-filters');
const featureImage = document.querySelector('#feature-image');
const venueImage = featureImage.dataset.fallbackSrc;
const featureName = document.querySelector('#feature-title');
const featureGenres = document.querySelector('#feature-genres');
const featureScore = document.querySelector('#feature-score');
const featureMetadata = document.querySelector('#feature-meta');
const featureDescription = document.querySelector('#feature-description');
const featureDetail = document.querySelector('#feature-detail');
const featureNavigation = document.querySelector('#feature-navigation');
const grid = document.querySelector('#poster-grid');
const catalog = document.querySelector('#now-showing');
const catalogTitle = document.querySelector('#catalog-title');
const shelvesContainer = document.querySelector('#catalog-shelves');
const shelves = [...shelvesContainer.querySelectorAll('[data-shelf]')].map((section) => {
    const controls = section.querySelector('.shelf-controls');
    return {
        section,
        rail: section.querySelector('.poster-rail'),
        controls,
        previous: controls.querySelector('[data-rail-prev]'),
        next: controls.querySelector('[data-rail-next]'),
    };
});
const posterTemplate = document.querySelector('#poster-template');
const search = document.querySelector('#catalog-search');
const sort = document.querySelector('#catalog-sort');
const filters = document.querySelector('#category-filters');
const reset = document.querySelector('#catalog-clear');
const count = document.querySelector('#catalog-count');
const loading = document.querySelector('#catalog-loading');
const catalogFeedback = document.querySelector('#catalog-feedback');
const retry = document.querySelector('#catalog-retry');
const detail = document.querySelector('#content-detail');
const detailRelated = detail.querySelector('.detail-related');
const relatedGrid = detail.querySelector('.related-grid');
const detailCollectionBadge = document.querySelector('#detail-collection-badge');
const detailCollectionGuest = document.querySelector('#detail-collection-guest');
const detailCollectionCreatorNote = document.querySelector('#detail-collection-creator-note');
const detailCollectionForm = document.querySelector('#detail-collection-form');
const detailCollectionStatus = document.querySelector('#detail-collection-status');
const detailCollectionProgress = document.querySelector('#detail-collection-progress');
const detailCollectionTotal = document.querySelector('#detail-collection-total');
const detailCollectionSubmit = document.querySelector('#detail-collection-submit');
const detailCollectionRemove = document.querySelector('#detail-collection-remove');
const detailCollectionManage = document.querySelector('#detail-collection-manage');
const detailCollectionFeedback = document.querySelector('#detail-collection-feedback');
const detailReviewsSummary = document.querySelector('#detail-reviews-summary');
const detailReviewGuest = document.querySelector('#detail-review-guest');
const detailReviewCreatorNote = document.querySelector('#detail-review-creator-note');
const detailReviewForm = document.querySelector('#detail-review-form');
const detailReviewFormTitle = document.querySelector('#detail-review-form-title');
const detailReviewStars = document.querySelector('#detail-review-stars');
const detailReviewStarButtons = [...detailReviewStars.querySelectorAll('.star-btn')];
const detailReviewRatingCaption = document.querySelector('#detail-review-rating-caption');
const detailReviewRating = document.querySelector('#detail-review-rating');
const detailReviewComment = document.querySelector('#detail-review-comment');
const detailReviewHint = document.querySelector('#detail-review-hint');
const detailReviewSubmit = document.querySelector('#detail-review-submit');
const detailReviewCancel = document.querySelector('#detail-review-cancel');
const detailReviewFeedback = document.querySelector('#detail-review-feedback');
const detailReviewsEmpty = document.querySelector('#detail-reviews-empty');
const detailReviewsList = document.querySelector('#detail-reviews-list');
const detailReviewsFooter = document.querySelector('#detail-reviews-footer');
const detailReviewsCaption = document.querySelector('#detail-reviews-caption');
const detailReviewsAllLink = document.querySelector('#detail-reviews-all');
const reviewItemTemplate = document.querySelector('#review-item-template');
const titleOrder = new Intl.Collator('id', { sensitivity: 'base', numeric: true });
const modalReviewPreviewLimit = 3;
const reviewRatingLabels = {
    1: 'Kurang memuaskan',
    2: 'Kurang',
    3: 'Cukup',
    4: 'Bagus',
    5: 'Sangat bagus',
};

let contents = [];
let features = [];
let featureIndex = 0;
let category = '';
let genre = '';
let currentUser = null;
let activeDetailItem = null;
let detailCollectionBusy = false;
let detailReviewBusy = false;
let isEditingReview = false;
let selectedReviewRating = 5;
let hoveredReviewRating = 0;
let activeReviews = [];
let activeReviewMeta = { total_reviews: 0, average_rating: null, has_more: false, own_review: null };
let activeReviewsRequestId = 0;
const collectionsByContentId = new Map();

function fill(element, values) {
    for (const [name, value] of Object.entries(values)) {
        element.querySelector(`[data-value="${name}"]`).textContent = value;
    }
}

function ratingText(item) {
    return `★ ${Number(item.rating ?? 0).toFixed(2)}`;
}

function showPoster(element, item, format = 'poster', onUploadError) {
    element.dataset.category = item.category?.slug ?? '';
    const image = element.querySelector('img');
    const placeholder = element.querySelector('.poster-fallback');
    const illustration = editorialArtwork(item, format);
    image.onerror = null;
    const uploadedUrl = item.thumbnail_url ? renderCover(image, item.thumbnail_url, placeholder) : '';
    if (uploadedUrl) {
        image.onerror = () => {
            image.onerror = null;
            renderCover(image, illustration, placeholder);
            onUploadError?.();
        };
    } else {
        renderCover(image, illustration, placeholder);
    }
    return { illustration, uploadedUrl };
}

function setCollectionControlsDisabled(disabled) {
    detailCollectionStatus.disabled = disabled;
    detailCollectionProgress.disabled = disabled;
    detailCollectionSubmit.disabled = disabled;
    detailCollectionRemove.disabled = disabled;
}

function renderDetailCollection({ preserveFeedback = false } = {}) {
    if (!activeDetailItem) {
        return;
    }

    if (!preserveFeedback) {
        feedback(detailCollectionFeedback);
    }

    if (!currentUser) {
        detailCollectionBadge.hidden = true;
        detailCollectionGuest.hidden = false;
        detailCollectionCreatorNote.hidden = true;
        detailCollectionForm.hidden = true;
        return;
    }

    if (currentUser.role !== 'user') {
        detailCollectionBadge.hidden = true;
        detailCollectionGuest.hidden = true;
        detailCollectionCreatorNote.hidden = false;
        detailCollectionForm.hidden = true;
        return;
    }

    detailCollectionGuest.hidden = true;
    detailCollectionCreatorNote.hidden = true;
    detailCollectionForm.hidden = false;

    const existing = collectionsByContentId.get(activeDetailItem.id);
    const totalParts = activeDetailItem.total_episodes_or_chapters;
    detailCollectionTotal.textContent = totalParts ? `/ ${totalParts}` : '';

    if (existing) {
        detailCollectionBadge.hidden = false;
        detailCollectionStatus.value = existing.status;
        detailCollectionProgress.value = String(existing.progress ?? 0);
        detailCollectionSubmit.textContent = 'Simpan perubahan';
        detailCollectionRemove.hidden = false;
        detailCollectionManage.hidden = false;
    } else {
        detailCollectionBadge.hidden = true;
        detailCollectionStatus.value = 'plan_to_consume';
        detailCollectionProgress.value = '0';
        detailCollectionSubmit.textContent = 'Tambah ke koleksi';
        detailCollectionRemove.hidden = true;
        detailCollectionManage.hidden = collectionsByContentId.size === 0;
    }
}

async function loadUserCollections() {
    collectionsByContentId.clear();
    if (currentUser?.role !== 'user') {
        renderDetailCollection();
        return;
    }

    try {
        const result = await apiFetch('collections', { authenticated: true });
        for (const entry of result.data) {
            if (entry.content?.id) {
                collectionsByContentId.set(entry.content.id, entry);
            }
        }
    } catch (error) {
        if (error.status !== 401 && error.status !== 403 && detail.open) {
            feedback(detailCollectionFeedback, `Gagal memuat status koleksi. ${error.message}`, 'error');
        }
    }
    renderDetailCollection({ preserveFeedback: true });
}

function setReviewControlsDisabled(disabled) {
    for (const button of detailReviewStarButtons) {
        button.disabled = disabled;
    }
    detailReviewComment.disabled = disabled;
    detailReviewSubmit.disabled = disabled;
    detailReviewCancel.disabled = disabled;
    for (const button of detailReviewsList.querySelectorAll('[data-edit-review], [data-delete-review]')) {
        button.disabled = disabled;
    }
}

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

function renderStarDisplay(container, rating) {
    const clamped = Math.max(0, Math.min(5, Number(rating) || 0));
    const stars = [];
    for (let index = 1; index <= 5; index++) {
        stars.push(createStarSvg(14, index <= clamped));
    }
    const score = document.createElement('span');
    score.className = 'review-score-num';
    score.textContent = `${clamped}/5`;
    container.setAttribute('aria-label', `Rating ${clamped} dari 5 bintang`);
    container.replaceChildren(...stars, score);
}

function renderStarPicker() {
    const displayValue = hoveredReviewRating || selectedReviewRating;
    detailReviewRating.value = String(selectedReviewRating);
    detailReviewRatingCaption.textContent = `${displayValue} / 5 · ${reviewRatingLabels[displayValue] ?? ''}`;
    for (const button of detailReviewStarButtons) {
        const value = Number(button.dataset.star);
        const active = value <= displayValue;
        const checked = value === selectedReviewRating;
        button.dataset.active = String(active);
        button.setAttribute('aria-checked', String(checked));
        button.tabIndex = checked ? 0 : -1;
    }
}

function setSelectedReviewRating(value) {
    selectedReviewRating = Math.max(1, Math.min(5, Number(value) || 5));
    renderStarPicker();
}

function findCurrentUserReview() {
    if (currentUser?.role !== 'user') {
        return null;
    }
    return activeReviews.find((entry) => entry.user?.id === currentUser.id)
        ?? (activeReviewMeta.own_review?.user?.id === currentUser.id ? activeReviewMeta.own_review : null);
}

function updateDetailReviewCounter() {
    if (!detailReviewHint) {
        return;
    }
    const length = detailReviewComment.value.trim().length;
    detailReviewHint.textContent = `${length} / 500 karakter · minimal 10 karakter`;
}

function openReviewEditor(review) {
    isEditingReview = true;
    setSelectedReviewRating(review.rating);
    detailReviewComment.value = review.comment;
    updateDetailReviewCounter();
    renderDetailReviews({ preserveFeedback: false });
    detailReviewComment.focus();
}

async function deleteOwnReview(review) {
    if (detailReviewBusy || !activeDetailItem || currentUser?.role !== 'user') {
        return;
    }

    detailReviewBusy = true;
    setReviewControlsDisabled(true);
    feedback(detailReviewFeedback, 'Menghapus ulasan…');

    try {
        await apiFetch(`reviews/${review.id}`, {
            method: 'DELETE',
            authenticated: true,
        });
        isEditingReview = false;
        setSelectedReviewRating(5);
        detailReviewComment.value = '';
        updateDetailReviewCounter();
        await loadDetailReviews(activeDetailItem.id, { preserveFeedback: true });
        feedback(detailReviewFeedback, 'Ulasan Anda telah dihapus. Anda dapat menulis ulasan baru kapan saja.', 'success');
    } catch (error) {
        feedback(detailReviewFeedback, error.fields?.comment?.[0] ?? error.message, 'error');
    } finally {
        detailReviewBusy = false;
        setReviewControlsDisabled(false);
    }
}

function renderDetailReviews({ preserveFeedback = false } = {}) {
    if (!activeDetailItem) {
        return;
    }

    if (!preserveFeedback) {
        feedback(detailReviewFeedback);
    }

    const total = Number(activeReviewMeta.total_reviews ?? activeReviews.length);
    const avgValue = activeReviewMeta.average_rating;
    if (total > 0 && avgValue !== null && avgValue !== undefined) {
        detailReviewsSummary.textContent = `★ ${Number(avgValue).toFixed(1)} · ${total} ulasan`;
    } else if (total > 0) {
        const avg = (activeReviews.reduce((sum, entry) => sum + Number(entry.rating ?? 0), 0) / activeReviews.length).toFixed(1);
        detailReviewsSummary.textContent = `★ ${avg} · ${total} ulasan`;
    } else {
        detailReviewsSummary.textContent = 'Belum ada ulasan';
    }

    const ownReview = findCurrentUserReview();
    if (!ownReview) {
        isEditingReview = false;
    }

    if (!currentUser) {
        detailReviewGuest.hidden = false;
        detailReviewCreatorNote.hidden = true;
        detailReviewForm.hidden = true;
    } else if (currentUser.role !== 'user') {
        detailReviewGuest.hidden = true;
        detailReviewCreatorNote.hidden = false;
        detailReviewForm.hidden = true;
    } else {
        detailReviewGuest.hidden = true;
        detailReviewCreatorNote.hidden = true;

        const showForm = !ownReview || isEditingReview;
        detailReviewForm.hidden = !showForm;

        if (showForm) {
            if (ownReview && isEditingReview) {
                detailReviewFormTitle.textContent = 'Edit ulasan Anda';
                detailReviewSubmit.textContent = 'Simpan perubahan';
                detailReviewCancel.hidden = false;
            } else {
                detailReviewFormTitle.textContent = 'Tulis ulasan Anda';
                detailReviewSubmit.textContent = 'Kirim ulasan';
                detailReviewCancel.hidden = true;
            }
            renderStarPicker();
        }
    }

    let previewItems = activeReviews.slice(0, modalReviewPreviewLimit);
    if (ownReview && !previewItems.some((entry) => entry.id === ownReview.id)) {
        previewItems = [ownReview, ...previewItems.slice(0, modalReviewPreviewLimit - 1)];
    }

    const nodes = previewItems.map((entry) => {
        const row = reviewItemTemplate.content.firstElementChild.cloneNode(true);
        const isOwn = currentUser?.role === 'user' && entry.user?.id === currentUser.id;
        const authorName = entry.user?.name ?? 'Pengguna';

        row.dataset.own = String(isOwn);
        row.querySelector('[data-avatar]').textContent = initialsOf(authorName);
        row.querySelector('[data-author]').textContent = authorName;
        row.querySelector('[data-own-badge]').hidden = !isOwn;
        row.querySelector('[data-date]').textContent = formatDate(entry.created_at);
        renderStarDisplay(row.querySelector('[data-stars]'), entry.rating);
        row.querySelector('[data-comment]').textContent = entry.comment;

        const ownerActions = row.querySelector('[data-owner-actions]');
        if (isOwn) {
            ownerActions.hidden = false;
            const editButton = row.querySelector('[data-edit-review]');
            const deleteButton = row.querySelector('[data-delete-review]');
            editButton.hidden = isEditingReview;
            editButton.addEventListener('click', () => openReviewEditor(entry));
            deleteButton.addEventListener('click', () => deleteOwnReview(entry));
        }

        const replyBox = row.querySelector('[data-reply-box]');
        if (entry.creator_reply) {
            replyBox.hidden = false;
            row.querySelector('[data-reply-date]').textContent = formatDate(entry.replied_at);
            row.querySelector('[data-reply-text]').textContent = entry.creator_reply;
        }
        return row;
    });

    detailReviewsList.replaceChildren(...nodes);
    detailReviewsEmpty.hidden = total > 0;

    if (total > 0 && activeDetailItem.slug) {
        detailReviewsFooter.hidden = false;
        detailReviewsAllLink.href = `/contents/${encodeURIComponent(activeDetailItem.slug)}/reviews`;
        detailReviewsAllLink.textContent = total > previewItems.length
            ? `Tampilkan semua ulasan (${total}) ↗`
            : `Lihat halaman ulasan (${total}) ↗`;
        detailReviewsCaption.textContent = total > previewItems.length
            ? `Menampilkan ${previewItems.length} dari ${total} ulasan terbaru`
            : `Menampilkan ${previewItems.length} ulasan terbaru`;
    } else {
        detailReviewsFooter.hidden = true;
    }
}

async function loadDetailReviews(contentId, { preserveFeedback = false } = {}) {
    const requestId = ++activeReviewsRequestId;
    if (!preserveFeedback) {
        activeReviews = [];
        activeReviewMeta = { total_reviews: 0, average_rating: null, has_more: false, own_review: null };
        isEditingReview = false;
        hoveredReviewRating = 0;
        setSelectedReviewRating(5);
        detailReviewComment.value = '';
        updateDetailReviewCounter();
        detailReviewsList.replaceChildren();
        detailReviewsEmpty.hidden = true;
        detailReviewsFooter.hidden = true;
        detailReviewsSummary.textContent = 'Memuat…';
        renderDetailReviews();
    }

    try {
        const result = await apiFetch(`contents/${contentId}/reviews?limit=${modalReviewPreviewLimit}`, {
            authenticated: Boolean(currentUser),
        });
        if (requestId !== activeReviewsRequestId || activeDetailItem?.id !== contentId) {
            return;
        }
        activeReviews = result.data ?? [];
        activeReviewMeta = result.meta ?? {
            total_reviews: activeReviews.length,
            average_rating: null,
            has_more: false,
            own_review: null,
        };
        renderDetailReviews({ preserveFeedback });
    } catch (error) {
        if (requestId !== activeReviewsRequestId) {
            return;
        }
        detailReviewsSummary.textContent = '';
        feedback(detailReviewFeedback, `Gagal memuat ulasan. ${error.message}`, 'error');
    }
}

function showDetail(item) {
    activeDetailItem = item;
    const format = item.category?.name ?? 'Konten';
    const status = statusLabels[item.status] ?? item.status ?? '';
    const parts = item.category?.slug === 'film' ? '' : item.total_episodes_or_chapters;

    fill(detail, {
        title: item.title,
        category: format,
        rating: ratingText(item),
        year: item.release_year ?? '',
        status,
        parts: parts || '',
        creator: item.creator_name || 'Belum tercatat',
        genre: item.genre || 'Belum tercatat',
        synopsis: item.synopsis || 'Sinopsis belum tersedia.',
    });
    detail.querySelector('[data-value="year"]').hidden = !item.release_year;
    detail.querySelector('[data-value="status"]').hidden = !status;
    detail.querySelector('[data-detail-parts]').hidden = !parts;

    const link = detail.querySelector('[data-cover-link]');
    const credit = detail.querySelector('.detail-art-credit');
    function setCoverLink(url) {
        link.hidden = !url;
        if (url) {
            link.href = url;
        } else {
            link.removeAttribute('href');
        }
    }
    const { illustration, uploadedUrl } = showPoster(detail.querySelector('.detail-backdrop'), item, 'wide', () => {
        setCoverLink('');
        credit.hidden = !illustration;
    });
    credit.hidden = Boolean(uploadedUrl) || !illustration;
    setCoverLink(uploadedUrl);

    const genres = new Set(genreNames(item));
    const related = contents.filter((candidate) => candidate.id !== item.id)
        .map((candidate) => ({
            candidate,
            score: (item.category?.slug && candidate.category?.slug === item.category.slug ? 3 : 0)
                + genreNames(candidate).filter((genre) => genres.has(genre)).length,
        }))
        .filter(({ score }) => score > 0)
        .sort((first, second) => second.score - first.score)
        .slice(0, 3);

    if (detail.open) {
        detail.querySelector('#detail-title').focus({ preventScroll: true });
    } else {
        detail.showModal();
    }
    relatedGrid.replaceChildren(...related.map(({ candidate }) => makeCard(candidate, 'wide')));
    detailRelated.hidden = related.length === 0;
    renderDetailCollection();
    loadDetailReviews(item.id);
    detail.scrollTop = 0;
}

function genreNames(item) {
    return (item.genre ?? '').toLocaleLowerCase('id').split(',').map((genre) => genre.trim()).filter(Boolean);
}

function makeCard(item, imageFormat = 'poster') {
    const card = posterTemplate.content.firstElementChild.cloneNode(true);
    fill(card, {
        title: item.title,
        category: item.category?.name ?? 'Konten',
        year: item.release_year ?? '',
        rating: ratingText(item),
    });
    const art = card.querySelector('.poster-art');
    const { illustration, uploadedUrl } = showPoster(art, item, imageFormat);
    if (imageFormat === 'poster' && illustration && !uploadedUrl) {
        art.dataset.lettering = item.title;
    }
    card.addEventListener('click', () => showDetail(item));
    return card;
}

function updateShelfControls(shelf) {
    const overflow = shelf.rail.scrollWidth - shelf.rail.clientWidth;
    shelf.controls.hidden = overflow <= 2;
    shelf.previous.disabled = shelf.rail.scrollLeft <= 2;
    shelf.next.disabled = shelf.rail.scrollLeft >= overflow - 2;
}

function showShelves(items) {
    shelvesContainer.hidden = items.length === 0;
    const groups = {
        rating: [...items].sort((first, second) => Number(second.rating) - Number(first.rating)).slice(0, 10),
        latest: [...items].sort((a, b) => b.id - a.id),
    };
    for (const shelf of shelves) {
        const name = shelf.section.dataset.shelf;
        const shelfItems = groups[name];
        shelf.section.hidden = shelfItems.length === 0;
        shelf.rail.replaceChildren(...shelfItems.map((item) => makeCard(item)));
        shelf.rail.scrollLeft = 0;
        updateShelfControls(shelf);
    }
}

function showFeature(index) {
    featureIndex = index;
    const item = features[featureIndex];
    const illustration = editorialArtwork(item, 'hero');
    featureImage.onerror = () => {
        featureImage.onerror = null;
        featureImage.src = venueImage;
    };
    featureImage.src = illustration || venueImage;
    featureImage.dataset.portrait = String(Boolean(illustration) && !featuredSlugs.includes(item.slug));
    featureName.textContent = item.title;
    document.querySelector('#feature-context').textContent = [item.category?.name, item.release_year].filter(Boolean).join('  /  ') || 'Sorotan katalog';
    const tags = (item.genre ?? '').split(',').map((genre) => genre.trim()).filter(Boolean).slice(0, 3);
    featureGenres.textContent = (tags.length ? tags : [item.category?.name, item.release_year].filter(Boolean)).join(' | ');
    featureScore.textContent = ratingText(item);
    featureDescription.textContent = item.synopsis || 'Buka detail untuk melihat informasi judul ini.';
    featureMetadata.hidden = false;
    featureDetail.hidden = false;
    [...featureNavigation.children].forEach((button, position) => {
        button.setAttribute('aria-pressed', String(position === index));
    });
}

function renderFeatureNavigation() {
    featureNavigation.replaceChildren(...features.map((item, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', `Tampilkan ${item.title}`);
        button.addEventListener('click', () => showFeature(index));
        return button;
    }));
    featureNavigation.hidden = features.length < 2;
}

function updateAddress(revealCatalog = false) {
    const url = new URL(window.location.href);
    for (const [key, value] of [
        ['category', category],
        ['genre', genre],
        ['search', search.value.trim()],
        ['sort', sort.value === 'terbaru' ? '' : sort.value],
    ]) {
        if (value) {
            url.searchParams.set(key, value);
        } else {
            url.searchParams.delete(key);
        }
    }
    if (revealCatalog) {
        url.hash = 'now-showing';
    }
    window.history.replaceState(null, '', url);
    window.dispatchEvent(new Event('flipplay:catalog-change'));
}

function renderCatalog() {
    const keyword = search.value.trim().toLocaleLowerCase('id');
    const matching = contents.filter((item) => {
        const text = [item.title, item.creator_name, item.genre, item.category?.name].join(' ').toLocaleLowerCase('id');
        return (!category || category === item.category?.slug) && (!genre || genreNames(item).includes(genre)) && text.includes(keyword);
    });
    if (sort.value === 'rating') {
        matching.sort((first, second) => Number(second.rating) - Number(first.rating));
    } else if (sort.value === 'judul') {
        matching.sort((first, second) => titleOrder.compare(first.title, second.title));
    }

    const filterActive = Boolean(category || genre || keyword || sort.value !== 'terbaru');
    showShelves(filterActive ? [] : matching);
    grid.replaceChildren(...(filterActive ? matching.map((item) => makeCard(item)) : []));
    catalogTitle.textContent = keyword ? 'Hasil pencarian' : 'Katalog FlipPlay';
    count.parentElement.hidden = !filterActive;
    feedback(count, `${matching.length} judul`);
    const emptyMessage = contents.length ? 'Tidak ada tayangan yang cocok.' : 'Belum ada tayangan yang dipublikasikan.';
    feedback(catalogFeedback, matching.length ? '' : emptyMessage, 'empty');
    reset.hidden = !filterActive;
}

function selectCategory(slug) {
    category = slug;
    for (const button of filters.querySelectorAll('button')) {
        const active = button.dataset.category === category;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    }
    renderCatalog();
}

function renderGenres(requestedGenre) {
    const names = [...new Set(contents.flatMap(genreNames))].sort(titleOrder.compare);
    genre = names.includes(requestedGenre) ? requestedGenre : '';
    genreFilters.hidden = names.length === 0;
    genreFilters.replaceChildren(...['', ...names].map((name) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.genre = name;
        button.textContent = name || 'Semua genre';
        button.setAttribute('aria-pressed', String(name === genre));
        return button;
    }));
}

genreFilters.addEventListener('click', (event) => {
    const chosen = event.target.closest('button[data-genre]');
    if (!chosen) return;
    genre = chosen.dataset.genre;
    for (const button of genreFilters.children) {
        button.setAttribute('aria-pressed', String(button === chosen));
    }
    renderCatalog();
    updateAddress();
});

function renderCategories(categories) {
    const buttons = [{ slug: '', name: 'Semua' }, ...categories].map((item) => {
        const button = document.createElement('button');
        button.className = 'filter-btn';
        button.type = 'button';
        button.textContent = item.name;
        button.dataset.category = item.slug;
        button.addEventListener('click', () => {
            selectCategory(item.slug);
            updateAddress();
        });
        return button;
    });
    filters.replaceChildren(...buttons);
}

async function loadCatalog() {
    retry.hidden = true;
    loading.hidden = false;
    feedback(catalogFeedback, 'Memuat katalog…');
    grid.setAttribute('aria-busy', 'true');
    try {
        const [catalog, categories] = await Promise.all([apiFetch('contents'), apiFetch('categories')]);
        contents = catalog.data;
        renderCategories(categories.data);
        features = featuredSlugs.map((slug) => contents.find((item) => item.slug === slug)).filter(Boolean);
        if (!features.length && contents.length) {
            features = contents.slice(0, 3);
        }
        if (features.length) {
            renderFeatureNavigation();
            showFeature(0);
        }
        const query = new URLSearchParams(window.location.search);
        search.value = (query.get('search') ?? search.value).slice(0, 120);
        renderGenres(query.get('genre'));
        const requestedSort = query.get('sort');
        sort.value = ['rating', 'judul'].includes(requestedSort) ? requestedSort : 'terbaru';
        const requestedCategory = query.get('category');
        selectCategory(categories.data.some(({ slug }) => slug === requestedCategory) ? requestedCategory : '');
        sort.disabled = false;
    } catch (error) {
        feedback(catalogFeedback, error.message, 'error');
        retry.hidden = false;
    } finally {
        loading.hidden = true;
        grid.setAttribute('aria-busy', 'false');
    }
}

for (const control of [search, sort]) {
    control.addEventListener(control === search ? 'input' : 'change', () => {
        if (sort.disabled) {
            return;
        }
        renderCatalog();
        updateAddress();
    });
}

search.form.addEventListener('submit', (event) => {
    if (sort.disabled) {
        return;
    }
    event.preventDefault();
    renderCatalog();
    updateAddress(true);
    catalog.focus({ preventScroll: true });
    catalog.scrollIntoView();
});

reset.addEventListener('click', () => {
    renderGenres('');
    search.value = '';
    sort.value = 'terbaru';
    selectCategory('');
    updateAddress();
    filters.querySelector('[aria-pressed="true"]')?.focus();
});

featureDetail.addEventListener('click', () => showDetail(features[featureIndex]));

for (const shelf of shelves) {
    const move = (direction) => shelf.rail.scrollBy({ left: shelf.rail.clientWidth * direction });
    shelf.previous.addEventListener('click', () => move(-1));
    shelf.next.addEventListener('click', () => move(1));
    shelf.rail.addEventListener('scroll', () => updateShelfControls(shelf), { passive: true });
    new ResizeObserver(() => updateShelfControls(shelf)).observe(shelf.rail);
}

detail.addEventListener('click', (event) => {
    if (event.target === detail) {
        const { top, right, bottom, left } = detail.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
            detail.close();
        }
    }
});
detail.addEventListener('close', () => {
    if (!detail.open) {
        activeDetailItem = null;
        activeReviews = [];
        activeReviewsRequestId++;
        isEditingReview = false;
        hoveredReviewRating = 0;
        relatedGrid.replaceChildren();
        detailRelated.hidden = true;
        detailReviewsList.replaceChildren();
        feedback(detailCollectionFeedback);
        feedback(detailReviewFeedback);
    }
});

for (const button of detailReviewStarButtons) {
    const value = Number(button.dataset.star);
    button.addEventListener('mouseenter', () => {
        if (detailReviewBusy) {
            return;
        }
        hoveredReviewRating = value;
        renderStarPicker();
    });
    button.addEventListener('click', () => {
        if (detailReviewBusy) {
            return;
        }
        setSelectedReviewRating(value);
    });
    button.addEventListener('keydown', (event) => {
        if (detailReviewBusy) {
            return;
        }
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
            next = Math.min(5, selectedReviewRating + 1);
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
            next = Math.max(1, selectedReviewRating - 1);
        }
        if (next !== null) {
            event.preventDefault();
            setSelectedReviewRating(next);
            detailReviewStarButtons[next - 1]?.focus();
        }
    });
}

detailReviewStars.addEventListener('mouseleave', () => {
    hoveredReviewRating = 0;
    renderStarPicker();
});

detailReviewCancel.addEventListener('click', () => {
    if (detailReviewBusy) {
        return;
    }
    isEditingReview = false;
    hoveredReviewRating = 0;
    renderDetailReviews({ preserveFeedback: false });
});

detailReviewComment.addEventListener('input', updateDetailReviewCounter);

detailReviewForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (detailReviewBusy || !activeDetailItem || currentUser?.role !== 'user') {
        return;
    }

    const comment = detailReviewComment.value.trim();
    const rating = selectedReviewRating;
    if (comment.length < 10) {
        feedback(detailReviewFeedback, 'Isi ulasan minimal 10 karakter dan tidak boleh hanya berisi spasi.', 'error');
        detailReviewComment.focus();
        return;
    }
    if (comment.length > 500) {
        feedback(detailReviewFeedback, 'Isi ulasan maksimal 500 karakter.', 'error');
        detailReviewComment.focus();
        return;
    }

    const ownReview = findCurrentUserReview();
    detailReviewBusy = true;
    setReviewControlsDisabled(true);
    feedback(detailReviewFeedback, ownReview ? 'Memperbarui ulasan…' : 'Mengirim ulasan…');

    try {
        await (ownReview
            ? apiFetch(`reviews/${ownReview.id}`, {
                method: 'PATCH',
                body: { rating, comment },
                authenticated: true,
            })
            : apiFetch(`contents/${activeDetailItem.id}/reviews`, {
                method: 'POST',
                body: { rating, comment },
                authenticated: true,
            }));

        isEditingReview = false;
        hoveredReviewRating = 0;
        await loadDetailReviews(activeDetailItem.id, { preserveFeedback: true });
        feedback(
            detailReviewFeedback,
            ownReview ? 'Perubahan ulasan tersimpan.' : 'Ulasan berhasil dikirim.',
            'success',
        );
    } catch (error) {
        feedback(detailReviewFeedback, error.fields?.comment?.[0] ?? error.message, 'error');
    } finally {
        detailReviewBusy = false;
        setReviewControlsDisabled(false);
    }
});

detailCollectionForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (detailCollectionBusy || !activeDetailItem || currentUser?.role !== 'user') {
        return;
    }

    const parsedProgress = Number.parseInt(detailCollectionProgress.value, 10);
    const progress = Number.isNaN(parsedProgress) ? 0 : parsedProgress;
    if (progress < 0) {
        feedback(detailCollectionFeedback, 'Progres tidak boleh bernilai negatif.', 'error');
        detailCollectionProgress.focus();
        return;
    }

    const existing = collectionsByContentId.get(activeDetailItem.id);
    const status = detailCollectionStatus.value;

    detailCollectionBusy = true;
    setCollectionControlsDisabled(true);
    feedback(detailCollectionFeedback, existing ? 'Memperbarui koleksi…' : 'Menambahkan ke koleksi…');

    try {
        const result = existing
            ? await apiFetch(`collections/${existing.id}`, {
                method: 'PATCH',
                body: { status, progress },
                authenticated: true,
            })
            : await apiFetch('collections', {
                method: 'POST',
                body: { content_id: activeDetailItem.id, status, progress },
                authenticated: true,
            });

        collectionsByContentId.set(activeDetailItem.id, result.data);
        renderDetailCollection({ preserveFeedback: true });
        feedback(
            detailCollectionFeedback,
            existing ? 'Koleksi berhasil diperbarui.' : 'Judul berhasil ditambahkan ke koleksi Anda.',
            'success',
        );
    } catch (error) {
        feedback(detailCollectionFeedback, error.message, 'error');
    } finally {
        detailCollectionBusy = false;
        setCollectionControlsDisabled(false);
    }
});

detailCollectionRemove.addEventListener('click', async () => {
    if (detailCollectionBusy || !activeDetailItem || currentUser?.role !== 'user') {
        return;
    }

    const existing = collectionsByContentId.get(activeDetailItem.id);
    if (!existing) {
        return;
    }

    detailCollectionBusy = true;
    setCollectionControlsDisabled(true);
    feedback(detailCollectionFeedback, 'Menghapus dari koleksi…');

    try {
        await apiFetch(`collections/${existing.id}`, {
            method: 'DELETE',
            authenticated: true,
        });
        collectionsByContentId.delete(activeDetailItem.id);
        renderDetailCollection({ preserveFeedback: true });
        feedback(detailCollectionFeedback, 'Judul dihapus dari koleksi Anda.', 'success');
    } catch (error) {
        feedback(detailCollectionFeedback, error.message, 'error');
    } finally {
        detailCollectionBusy = false;
        setCollectionControlsDisabled(false);
    }
});

retry.addEventListener('click', loadCatalog);
loadCatalog();
refreshSession().then((user) => {
    currentUser = user;
    if (user?.role === 'user') {
        if (activeDetailItem) {
            loadDetailReviews(activeDetailItem.id, { preserveFeedback: true });
        }
        return loadUserCollections();
    }
    renderDetailCollection();
    renderDetailReviews({ preserveFeedback: true });
}).catch((error) => {
    if (error.status !== 401) {
        const sessionNotice = document.createElement('p');
        sessionNotice.className = 'container feedback';
        sessionNotice.setAttribute('role', 'status');
        feedback(sessionNotice, `Gagal memeriksa sesi. ${error.message}`, 'error');
        document.querySelector('main').prepend(sessionNotice);
    }
});
