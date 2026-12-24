const API_BASE = window.FLIPPLAY_CONFIG.API_BASE_URL.replace(/\/$/, '');
const CREATOR_PATH = window.FLIPPLAY_CONFIG.CREATOR_MEDIA_PATH;
const getToken = () => localStorage.getItem('token');
function getProfile() {
  try { return JSON.parse(localStorage.getItem('profile')) || null; } catch { return null; }
}
function setSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('profile', JSON.stringify(user));
  localStorage.setItem('role', user.role);
}
function clearSession() {
  for (const key of ['token', 'profile', 'role']) localStorage.removeItem(key);
}
function goLogin(message, type = 'error') {
  clearSession();
  sessionStorage.setItem('flash', JSON.stringify({message, type}));
  location.replace('login.html');
}
class ApiError extends Error {
  constructor(message, status, errors = {}) { super(message); this.status = status; this.errors = errors; }
}
async function apiFetch(path, {method = 'GET', body, protectedRoute = false, signal} = {}) {
  const headers = {Accept: 'application/json'};
  const token = getToken();
  if (protectedRoute && token) headers.Authorization = 'Bearer ' + token;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  let response;
  try { response = await fetch(API_BASE + path, {method, body, headers, signal}); }
  catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Tidak dapat terhubung ke API. Periksa URL, CORS, dan koneksi.', 0);
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (response.status === 401 && protectedRoute) {
    goLogin('Sesi telah berakhir. Silakan masuk kembali.');
    throw new ApiError('Sesi berakhir.', 401);
  }
  if (!response.ok) {
    throw new ApiError(response.status === 403 ? 'Akses ditolak (403). Fitur ini khusus creator.' : data?.message || 'Request gagal (' + response.status + ').', response.status, data?.errors);
  }
  if (data === null && response.status !== 204) throw new ApiError('Respons API bukan JSON yang valid.', response.status);
  return data;
}
function showStatus(el, message = '', type = '') {
  el.className = 'status' + (type ? ' ' + type : '');
  el.textContent = message;
}
function busy(button, enabled, label = 'Memproses…') {
  if (enabled) { button.dataset.original = button.textContent; button.textContent = label; button.disabled = true; }
  else { button.textContent = button.dataset.original || button.textContent; button.disabled = false; }
}
function clearErrors(form) {
  form.querySelectorAll('.field-error').forEach(e => e.textContent = '');
  form.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
}
function fieldErrors(form, errors) {
  for (const [name, messages] of Object.entries(errors || {})) {
    const el = form.querySelector('[data-error="' + CSS.escape(name) + '"]');
    if (el) el.textContent = [].concat(messages).join(' ');
    form.elements.namedItem(name)?.setAttribute('aria-invalid', 'true');
  }
}
function readFlash(el) {
  const raw = sessionStorage.getItem('flash');
  if (!raw) return;
  sessionStorage.removeItem('flash');
  try { const {message,type} = JSON.parse(raw); showStatus(el,message,type); } catch {}
}
function renderNavigation() {
  const profile = getProfile();
  const signed = !!getToken() && !!profile;
  const page = document.body.dataset.page;
  const header = document.querySelector('#site-header');
  header.innerHTML = '<div class="head-inner"><a href="index.html" class="brand"><span class="brand-icon">▶</span>flip<em>play.</em></a><nav class="nav" aria-label="Navigasi utama"><a data-link="home" href="index.html">Jelajahi</a><a data-link="favorites" href="favorites.html" hidden>Favorit</a><a data-link="studio" href="creator.html" hidden>Creator Studio</a></nav><div class="account"><span class="account-label" id="account-label" hidden></span><a class="btn ghost small" id="nav-login" href="login.html">Masuk</a><a class="btn small" id="nav-register" href="register.html">Daftar</a><button class="btn ghost small" id="nav-logout" hidden>Keluar</button></div></div>';
  header.querySelector('[data-link="' + page + '"]')?.classList.add('active');
  if (!signed) return;
  header.querySelector('#nav-login').hidden = true;
  header.querySelector('#nav-register').hidden = true;
  const label = header.querySelector('#account-label');
  label.hidden = false;
  label.textContent = profile.name + ' · ' + profile.role;
  header.querySelector('[data-link="favorites"]').hidden = false;
  header.querySelector('[data-link="studio"]').hidden = profile.role !== 'creator';
  const logout = header.querySelector('#nav-logout');
  logout.hidden = false;
  logout.addEventListener('click', async () => {
    busy(logout, true, 'Keluar…');
    try {
      await apiFetch('/auth/logout', {method:'POST', protectedRoute:true});
      goLogin('Kamu sudah keluar.', 'success');
    } catch (e) {
      if (e.status !== 401) {
        alert('Logout belum berhasil: ' + e.message + ' Coba lagi.');
        busy(logout, false);
      }
    }
  });
}
async function requireAuth(message = 'Masuk untuk mengakses halaman ini.') {
  if (!getToken()) { goLogin(message); return false; }
  const result = await apiFetch('/auth/me', {protectedRoute:true});
  if (!result.user) { goLogin(message); return false; }
  setSession(getToken(), result.user);
  return true;
}
async function requireCreator() {
  if (!getToken()) { goLogin('Masuk sebagai creator untuk mengakses Studio.'); return false; }
  const local = getProfile();
  if (!local || local.role !== 'creator') { goLogin('Halaman Studio khusus creator. Silakan masuk dengan akun creator.'); return false; }
  // Role from localStorage is only for UX; always check live API.
  const result = await apiFetch('/auth/me', {protectedRoute:true});
  if (result.user?.role !== 'creator') { goLogin('Akses ditolak. Akun ini bukan creator.'); return false; }
  setSession(getToken(), result.user);
  return true;
}
function listResponse(json) {
  return {items: Array.isArray(json) ? json : (json.data || []), last: json.meta?.last_page || json.last_page || 1, total: json.meta?.total ?? json.total ?? (json.data || []).length};
}
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function cover(item, extra = '') {
  const node = el('div','cover c' + (Number(item.id || 0) % 4) + ' ' + extra);
  node.append(el('span','',item.judul || 'FlipPlay'));
  if (item.file_url) {
    try {
      const url = new URL(item.file_url, API_BASE);
      if (!['http:','https:'].includes(url.protocol)) return node;
      const img = el('img'); img.alt = 'Cover ' + item.judul; img.loading = 'lazy'; img.src = url.href;
      img.addEventListener('error', () => img.remove()); node.append(img);
    } catch {}
  }
  return node;
}
renderNavigation();
