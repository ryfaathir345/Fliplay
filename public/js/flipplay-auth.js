import { apiFetch, feedback, goToLogin, pages, refreshSession, showFieldErrors, signIn } from './flipplay-client.js';

const form = document.querySelector('#auth-form');
const notice = document.querySelector('#auth-notice');
const formFeedback = document.querySelector('#auth-feedback');
const submit = form.querySelector('[type="submit"]');
const passwordToggle = document.querySelector('#password-toggle');
const registering = form.dataset.action === 'register';
const query = new URLSearchParams(window.location.search);
const nextPage = query.get('next');
const notices = new Map([
    ['required', 'Silakan masuk untuk membuka Creator Studio.'],
    ['forbidden', 'Creator Studio hanya tersedia untuk akun kreator. Masuk dengan akun kreator untuk melanjutkan.'],
    ['collection-required', 'Silakan masuk dengan akun pengguna untuk menambahkan atau membuka koleksi pribadi.'],
    ['collection-forbidden', 'Koleksi hanya tersedia untuk akun pengguna, bukan kreator. Masuk dengan akun pengguna untuk melanjutkan.'],
    ['review-required', 'Silakan masuk dengan akun pengguna untuk menulis ulasan.'],
    ['expired', 'Sesi berakhir atau token tidak valid. Silakan masuk kembali.'],
    ['registered', 'Akun berhasil dibuat. Silakan masuk.'],
    ['logged-out', 'Anda sudah keluar dari FlipPlay.'],
    ['logout-error', 'Sesi di browser sudah dihapus. Server gagal mengonfirmasi logout.'],
]);

const currentNotice = query.get('notice');
feedback(notice, notices.get(currentNotice));
if (currentNotice === 'registered') {
    form.elements.email.value = sessionStorage.getItem('flipplay.registered-email') ?? '';
    sessionStorage.removeItem('flipplay.registered-email');
}

refreshSession().catch((error) => {
    if (error.status !== 401 && !currentNotice) {
        feedback(notice, error.message, 'error');
    }
});

const passwordIconShow = passwordToggle.querySelector('[data-icon-show]');
const passwordIconHide = passwordToggle.querySelector('[data-icon-hide]');

passwordToggle.addEventListener('click', () => {
    const password = form.elements.password;
    const revealed = password.type === 'password';
    password.type = revealed ? 'text' : 'password';
    passwordToggle.setAttribute('aria-pressed', String(revealed));
    passwordToggle.setAttribute('aria-label', revealed ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    if (passwordIconShow && passwordIconHide) {
        passwordIconShow.toggleAttribute('hidden', revealed);
        passwordIconHide.toggleAttribute('hidden', !revealed);
    }
});

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) {
        return;
    }
    showFieldErrors(form);
    submit.disabled = true;
    feedback(formFeedback, registering ? 'Mendaftarkan akun…' : 'Memeriksa akun…');
    let navigating = false;
    try {
        const body = Object.fromEntries(new FormData(form));
        const result = await apiFetch(`auth/${form.dataset.action}`, { method: 'POST', body });
        if (registering) {
            sessionStorage.setItem('flipplay.registered-email', result.user.email);
            goToLogin('registered');
        } else {
            signIn(result);
            let destination = pages.home;
            if (nextPage === 'studio' && result.user.role === 'creator') {
                destination = pages.studio;
            } else if (nextPage === 'collections' && result.user.role === 'user') {
                destination = pages.collections;
            }
            window.location.replace(destination);
        }
        navigating = true;
    } catch (error) {
        feedback(formFeedback, error.message, 'error');
        showFieldErrors(form, error.fields)?.focus();
    } finally {
        if (!navigating) {
            submit.disabled = false;
        }
    }
});
