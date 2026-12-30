import { apiFetch, feedback, refreshSession, renderCover, statusLabels } from './flipplay-client.js';
import { editorialArtwork } from './flipplay-artwork.js';

const featuredSlugs = ['gundala-putra-petir', 'interstellar', 'frieren-beyond-journeys-end'];
const screenCategories = new Set(['film', 'anime']);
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
const filterPanel = document.querySelector('#catalog-filter');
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
const titleOrder = new Intl.Collator('id', { sensitivity: 'base', numeric: true });

let contents = [];
let features = [];
let featureIndex = 0;
let category = '';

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

function showDetail(item) {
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
    showPoster(card.querySelector('.poster-art'), item, imageFormat);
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
        screen: items.filter((item) => screenCategories.has(item.category?.slug)),
        rating: [...items].sort((first, second) => Number(second.rating) - Number(first.rating)).slice(0, 10),
        reading: items.filter((item) => !screenCategories.has(item.category?.slug)),
    };
    for (const shelf of shelves) {
        const name = shelf.section.dataset.shelf;
        const shelfItems = groups[name];
        shelf.section.hidden = shelfItems.length === 0;
        shelf.rail.replaceChildren(...shelfItems.map((item) => makeCard(item, name === 'rating' ? 'poster' : 'wide')));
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
        return (!category || category === item.category?.slug) && text.includes(keyword);
    });
    if (sort.value === 'rating') {
        matching.sort((first, second) => Number(second.rating) - Number(first.rating));
    } else if (sort.value === 'judul') {
        matching.sort((first, second) => titleOrder.compare(first.title, second.title));
    }

    const filterActive = Boolean(category || keyword || sort.value !== 'terbaru');
    const browsing = !filterActive && matching.length > 0;
    catalog.dataset.browsing = String(browsing);
    catalogTitle.classList.toggle('sr-only', browsing);
    showShelves(filterActive ? [] : matching);
    grid.replaceChildren(...(filterActive ? matching.map((item) => makeCard(item)) : []));
    catalogTitle.textContent = keyword ? 'Hasil pencarian' : filterActive ? 'Katalog FlipPlay' : 'Pilihan FlipPlay';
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
    search.value = '';
    sort.value = 'terbaru';
    selectCategory('');
    updateAddress();
    filterPanel.querySelector('summary').focus();
});

featureDetail.addEventListener('click', () => showDetail(features[featureIndex]));

document.addEventListener('click', (event) => {
    if (filterPanel.open && !filterPanel.contains(event.target)) {
        filterPanel.open = false;
    }
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented && filterPanel.open && !detail.open) {
        filterPanel.open = false;
        filterPanel.querySelector('summary').focus();
    }
});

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
        relatedGrid.replaceChildren();
        detailRelated.hidden = true;
    }
});

retry.addEventListener('click', loadCatalog);
loadCatalog();
refreshSession().catch((error) => {
    if (error.status !== 401) {
        const sessionNotice = document.createElement('p');
        sessionNotice.className = 'container feedback';
        sessionNotice.setAttribute('role', 'status');
        feedback(sessionNotice, `Gagal memeriksa sesi. ${error.message}`, 'error');
        document.querySelector('main').prepend(sessionNotice);
    }
});
