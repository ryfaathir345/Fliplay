const { apiUrl, loginUrl, homeUrl, studioUrl, collectionsUrl } = document.body.dataset;
const tokenKey = 'flipplay.token';
const userKey = 'flipplay.user';

export const pages = { login: loginUrl, home: homeUrl, studio: studioUrl, collections: collectionsUrl };
export const statusLabels = { ongoing: 'Berlangsung', completed: 'Selesai', upcoming: 'Akan datang' };
export const collectionStatusLabels = {
    plan_to_consume: 'Rencana',
    reading: 'Sedang dibaca',
    watching: 'Sedang ditonton',
    completed: 'Selesai',
};

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});

export function formatDate(value) {
    if (!value) {
        return '';
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? '' : dateFormatter.format(parsed);
}

export function signIn({ token, user }) {
    localStorage.setItem(tokenKey, token);
    localStorage.setItem(userKey, JSON.stringify(user));
}

function clearSession() {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
}

export function goToLogin(notice, { returnToStudio = false, next = '' } = {}) {
    const url = new URL(pages.login, window.location.origin);
    url.searchParams.set('notice', notice);
    const targetNext = next || (returnToStudio ? 'studio' : '');
    if (targetNext) {
        url.searchParams.set('next', targetNext);
    }
    window.location.replace(url);
}

export async function apiFetch(endpoint, { method = 'GET', body, authenticated = false } = {}) {
    const headers = { Accept: 'application/json' };
    const token = authenticated ? localStorage.getItem(tokenKey) : null;
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    if (body !== undefined && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(`${(apiUrl || '/api').replace(/\/+$/, '')}/${endpoint}`, { method, headers, body });
    } catch {
        throw new Error('FlipPlay tidak dapat terhubung ke API. Coba lagi.');
    }

    const json = await response.json().catch(() => null);
    if (response.ok && json !== null) {
        return json;
    }

    const messages = {
        401: authenticated ? 'Sesi berakhir. Silakan masuk kembali.' : 'Email atau kata sandi salah.',
        403: 'Akun ini tidak memiliki izin untuk mengakses data tersebut.',
        404: 'Data yang diminta tidak ditemukan.',
        409: 'Data sudah tersimpan sebelumnya.',
        413: 'Ukuran unggahan melebihi batas server.',
        422: 'Periksa kembali kolom yang ditandai.',
    };
    const error = new Error(messages[response.status] ?? 'API gagal memproses permintaan. Coba lagi.');
    error.status = response.status;
    error.fields = json?.errors ?? {};

    if (authenticated && response.status === 401 && token === localStorage.getItem(tokenKey)) {
        const inStudio = window.location.pathname === pages.studio;
        const inCollections = window.location.pathname === pages.collections;
        const hadSession = Boolean(token || localStorage.getItem(userKey));
        clearSession();
        const notice = hadSession ? 'expired' : (inCollections ? 'collection-required' : 'required');
        const next = inStudio ? 'studio' : (inCollections ? 'collections' : '');
        goToLogin(notice, { next });
    }

    throw error;
}

export function feedback(element, message = '', state = '') {
    element.textContent = message;
    element.dataset.state = state;
    element.hidden = message === '';
}

export function showFieldErrors(form, errors = {}) {
    let firstInvalidField;
    for (const output of form.querySelectorAll('[data-error-for]')) {
        const name = output.dataset.errorFor;
        const message = errors[name]?.[0] ?? '';
        const field = form.elements.namedItem(name);
        feedback(output, message);
        if (message) {
            field.setAttribute('aria-invalid', 'true');
            firstInvalidField ??= field;
        } else {
            field.removeAttribute('aria-invalid');
        }
    }
    return firstInvalidField;
}

export function renderCover(image, coverUrl, placeholder) {
    image.hidden = true;
    if (placeholder) {
        placeholder.hidden = false;
    }

    let url = '';
    if (coverUrl) {
        try {
            const imageUrl = new URL(coverUrl, window.location.origin);
            if (['http:', 'https:'].includes(imageUrl.protocol)) {
                url = imageUrl.href;
            }
        } catch {
            // An invalid URL gets the same fallback as a missing cover.
        }
    }

    if (url) {
        image.onload = () => {
            image.hidden = false;
            if (placeholder) {
                placeholder.hidden = true;
            }
        };
        if (image.src === url && image.complete && image.naturalWidth) {
            image.onload();
        } else {
            image.src = url;
        }
    } else {
        image.onload = null;
        image.removeAttribute('src');
    }
    return url;
}

const studioLink = document.querySelector('[data-studio-link]');
const collectionsLink = document.querySelector('[data-collections-link]');
const collectionsNav = document.querySelector('[data-collections-nav]');
const loginLink = document.querySelector('[data-login-link]');
const accountName = document.querySelector('[data-account-name]');
const accountToggle = document.querySelector('[data-account-toggle]');
const accountInitials = document.querySelector('[data-account-initials]');
const logoutButton = document.querySelector('[data-logout]');

export async function refreshSession({ required = false } = {}) {
    const token = localStorage.getItem(tokenKey);
    if (!required && !token && !localStorage.getItem(userKey)) {
        return null;
    }

    const { user } = await apiFetch('auth/me', { authenticated: true });
    if (token !== localStorage.getItem(tokenKey)) {
        window.location.reload();
        return null;
    }
    localStorage.setItem(userKey, JSON.stringify(user));
    studioLink.hidden = user.role !== 'creator';
    if (collectionsLink) {
        collectionsLink.hidden = user.role !== 'user';
    }
    if (collectionsNav) {
        collectionsNav.hidden = user.role !== 'user';
    }
    loginLink.hidden = true;
    accountName.textContent = user.name;
    accountName.hidden = false;
    accountInitials.textContent = user.name.trim().split(/\s+/).slice(0, 2)
        .map((part) => Array.from(part)[0] ?? '').join('').toLocaleUpperCase('id') || 'F';
    accountToggle.hidden = false;
    logoutButton.hidden = false;

    return user;
}

logoutButton.addEventListener('click', async () => {
    const token = localStorage.getItem(tokenKey);
    logoutButton.disabled = true;
    logoutButton.textContent = 'Keluar…';
    let notice = 'logged-out';
    try {
        await apiFetch('auth/logout', { method: 'POST', authenticated: true });
    } catch (error) {
        if (error.status === 401) {
            if (localStorage.getItem(tokenKey)) {
                window.location.reload();
            }
            return;
        }
        notice = 'logout-error';
    }
    if (token !== localStorage.getItem(tokenKey)) {
        window.location.reload();
        return;
    }
    clearSession();
    goToLogin(notice);
});

window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        window.location.reload();
    }
});
