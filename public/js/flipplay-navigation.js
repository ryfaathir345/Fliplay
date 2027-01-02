const menuToggle = document.querySelector('#nav-toggle');
const searchToggle = document.querySelector('#nav-search-toggle');
const desktopSearchToggle = document.querySelector('#nav-desktop-search');
const searchToggles = [searchToggle, desktopSearchToggle];
const navbar = document.querySelector('.navbar');
const menu = document.querySelector('#primary-menu');
const navSearch = document.querySelector('#nav-search');
const searchInput = navSearch.elements.search;
const account = document.querySelector('.nav-account');
const accountToggle = account.querySelector('[data-account-toggle]');
const accountPanel = document.querySelector('#nav-account-panel');
const mobile = window.matchMedia('(max-width: 720px)');

let panel = '';

function setPanel(next, restoreFocus = false) {
    const previous = panel;
    setAccountOpen(false);
    panel = next;
    navbar.dataset.panel = next;
    menuToggle.setAttribute('aria-expanded', String(next === 'menu'));
    menuToggle.setAttribute('aria-label', next === 'menu' ? 'Tutup menu' : 'Buka menu');
    for (const toggle of searchToggles) {
        toggle.setAttribute('aria-expanded', String(next === 'search'));
        toggle.setAttribute('aria-label', next === 'search' ? 'Tutup pencarian' : 'Buka pencarian');
    }

    if (next === 'search') {
        searchInput.focus({ preventScroll: true });
    } else if (restoreFocus) {
        const visibleSearchToggle = mobile.matches ? searchToggle : desktopSearchToggle;
        (previous === 'search' ? visibleSearchToggle : menuToggle).focus();
    }
}

function accountIsOpen() {
    return accountToggle.getAttribute('aria-expanded') === 'true';
}

function setAccountOpen(open) {
    accountToggle.setAttribute('aria-expanded', String(open));
    accountToggle.setAttribute('aria-label', open ? 'Tutup menu akun' : 'Menu akun');
}

menuToggle.addEventListener('click', () => setPanel(panel === 'menu' ? '' : 'menu'));
for (const toggle of searchToggles) {
    toggle.addEventListener('click', () => setPanel(panel === 'search' ? '' : 'search'));
}
accountToggle.addEventListener('click', () => setAccountOpen(!accountIsOpen()));

navSearch.addEventListener('submit', () => {
    if (panel) {
        setPanel('', true);
    }
});

if (document.body.classList.contains('front-page')) {
    const links = navbar.querySelectorAll('[data-destination]');

    function updateActiveLink() {
        const query = new URLSearchParams(window.location.search);
        const category = query.get('category');
        let active = 'home';
        if (category === 'film' || category === 'anime') {
            active = category;
        } else if (!category && !query.get('search') && query.get('sort') === 'rating') {
            active = 'rating';
        } else if (category || query.has('genre') || query.has('search') || query.has('sort') || window.location.hash === '#now-showing') {
            active = 'catalog';
        }
        for (const link of links) {
            if (link.dataset.destination === active) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        }
    }

    updateActiveLink();
    window.addEventListener('hashchange', updateActiveLink);
    window.addEventListener('flipplay:catalog-change', updateActiveLink);
}

document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
    }
    if (accountIsOpen()) {
        event.preventDefault();
        setAccountOpen(false);
        accountToggle.focus();
    } else if (panel) {
        event.preventDefault();
        setPanel('', true);
    }
});

document.addEventListener('click', (event) => {
    if (accountIsOpen() && !account.contains(event.target)) {
        setAccountOpen(false);
    }
    if (!panel || menuToggle.contains(event.target) || searchToggles.some((toggle) => toggle.contains(event.target))) {
        return;
    }

    const inside = (panel === 'search' ? navSearch : menu).contains(event.target);
    if (!inside || event.target.closest('a')) {
        setPanel('', inside || event.target.closest('.nav-scrim') !== null);
    }
});

navbar.addEventListener('focusout', (event) => {
    if (panel && event.relatedTarget && !navbar.contains(event.relatedTarget)) {
        setPanel('');
    }
});

account.addEventListener('focusout', (event) => {
    if (accountIsOpen() && event.relatedTarget && !account.contains(event.relatedTarget)) {
        setAccountOpen(false);
    }
});

mobile.addEventListener('change', (event) => {
    const active = document.activeElement;
    setPanel('');
    if (event.matches && menu.contains(active)) {
        menuToggle.focus();
    } else if (!event.matches && (active === menuToggle || active === searchToggle || navSearch.contains(active) || accountPanel.contains(active))) {
        desktopSearchToggle.focus();
    }
});
