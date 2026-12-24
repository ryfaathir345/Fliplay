let currentPage = 1, currentType = '', currentSearch = '', lastPage = 1, requestId = 0;
let favoriteIds = new Set();
const catalog = document.querySelector('#catalog');
const statusEl = document.querySelector('#catalog-status');
const detail = document.querySelector('#detail');

function setFavoriteButtonState(button, isFav) {
  button.setAttribute('aria-pressed', String(isFav));
  button.textContent = isFav ? '♥ Tersimpan di Favorit' : '♡ Tambah ke Favorit';
}

function syncFavoriteButtons(mediaId) {
  const isFav = favoriteIds.has(Number(mediaId));
  document.querySelectorAll('[data-fav-id="' + CSS.escape(String(mediaId)) + '"]').forEach(btn => {
    setFavoriteButtonState(btn, isFav);
  });
}

async function toggleFavorite(mediaId, button) {
  const id = Number(mediaId);
  if (!getToken()) {
    goLogin('Masuk terlebih dahulu untuk menyimpan media ke favorit.');
    return;
  }
  const currentlyFav = favoriteIds.has(id);
  busy(button, true, currentlyFav ? 'Menghapus…' : 'Menyimpan…');
  try {
    if (currentlyFav) {
      await apiFetch('/favorites/' + encodeURIComponent(id), { method: 'DELETE', protectedRoute: true });
      favoriteIds.delete(id);
      showStatus(statusEl, 'Media dihapus dari favorit.', 'success');
    } else {
      await apiFetch('/favorites/' + encodeURIComponent(id), { method: 'POST', protectedRoute: true });
      favoriteIds.add(id);
      showStatus(statusEl, 'Media ditambahkan ke favorit.', 'success');
    }
    syncFavoriteButtons(id);
  } catch (e) {
    if (e.status !== 401) showStatus(statusEl, e.message, 'error');
  } finally {
    button.disabled = false;
    setFavoriteButtonState(button, favoriteIds.has(id));
  }
}

async function loadFavoriteIds() {
  if (!getToken()) { favoriteIds = new Set(); return; }
  try {
    const res = await apiFetch('/favorites/ids', { protectedRoute: true });
    favoriteIds = new Set((res.data || []).map(Number));
  } catch (e) {
    if (e.status !== 401) favoriteIds = new Set();
  }
}

function mediaCard(item) {
  const card = el('article', 'media-card');
  const openBtn = el('button', 'card-open');
  openBtn.type = 'button';
  openBtn.append(cover(item));
  const meta = el('div', 'card-meta'), top = el('div', 'card-top');
  top.append(el('span', 'pill', item.tipe || 'Media'), el('span', 'rating', item.rating == null ? '—' : '★ ' + item.rating));
  meta.append(top, el('h3', '', item.judul), el('p', '', [item.tahun, item.genre].filter(Boolean).join(' · ')));
  openBtn.append(meta);
  openBtn.addEventListener('click', () => showDetail(item.id));

  const actions = el('div', 'card-actions');
  const favBtn = el('button', 'fav-btn');
  favBtn.type = 'button';
  favBtn.dataset.favId = String(item.id);
  setFavoriteButtonState(favBtn, favoriteIds.has(Number(item.id)));
  favBtn.addEventListener('click', () => toggleFavorite(item.id, favBtn));
  actions.append(favBtn);

  card.append(openBtn, actions);
  return card;
}

async function loadCatalog() {
  const id = ++requestId; catalog.replaceChildren();
  showStatus(statusEl, 'Memuat katalog…'); document.querySelector('#pager').hidden = true;
  try {
    const query = new URLSearchParams({ page: currentPage, per_page: 12, search: currentSearch, tipe: currentType });
    const [mediaJson] = await Promise.all([apiFetch('/media?' + query), loadFavoriteIds()]);
    const { items, last, total } = listResponse(mediaJson);
    if (id !== requestId) return;
    lastPage = last; document.querySelector('#count').textContent = total + ' media ditemukan';
    if (!items.length) catalog.append(el('div', 'empty', 'Belum ada media yang cocok. Coba kata kunci lain.'));
    for (const item of items) catalog.append(mediaCard(item));
    if (items.length && !currentType && !currentSearch && currentPage === 1) {
      const box = document.querySelector('#featured'); const media = items[0];
      const featureText = el('div', 'feature-text', 'Pilihan katalog');
      featureText.append(el('strong', '', media.judul), el('span', '', media.tipe + ' · ' + media.tahun));
      box.replaceChildren(cover(media, 'feature-card'), featureText);
    }
    document.querySelector('#pager').hidden = last === 1;
    document.querySelector('#page-label').textContent = currentPage + ' / ' + last;
    document.querySelector('#prev').disabled = currentPage <= 1;
    document.querySelector('#next').disabled = currentPage >= last;
    showStatus(statusEl, '');
  } catch (e) {
    if (id === requestId) {
      showStatus(statusEl, e.message, 'error');
      const retry = el('button', 'btn secondary small', 'Coba lagi');
      retry.onclick = loadCatalog;
      catalog.append(retry);
    }
  }
}

document.querySelector('#filters').addEventListener('click', event => {
  const button = event.target.closest('button[data-type]'); if (!button) return;
  currentType = button.dataset.type; currentPage = 1;
  document.querySelectorAll('#filters button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  loadCatalog();
});
document.querySelector('#search-form').addEventListener('submit', e => { e.preventDefault(); currentSearch = e.target.elements.search.value.trim(); currentPage = 1; loadCatalog(); });
document.querySelector('#prev').onclick = () => { if (currentPage > 1) { currentPage--; loadCatalog(); } };
document.querySelector('#next').onclick = () => { if (currentPage < lastPage) { currentPage++; loadCatalog(); } };
document.querySelector('#close-detail').onclick = () => detail.close();

let detailId = 0;
async function showDetail(id) {
  const marker = ++detailId, content = document.querySelector('#detail-content');
  content.textContent = 'Memuat detail…'; detail.showModal();
  try {
    const data = await apiFetch('/media/' + encodeURIComponent(id)); if (marker !== detailId) return;
    const m = data.data || data;
    const tags = el('div', 'detail-tags');
    for (const tag of [m.tipe, m.genre, m.tahun, m.rating != null ? '★ ' + m.rating : null, m.status, m.episode ? m.episode + ' episode' : null, m.chapter ? m.chapter + ' chapter' : null, m.studio, m.penulis, m.network].filter(Boolean)) {
      tags.append(el('span', 'pill', tag));
    }
    const detailActions = el('div', 'detail-actions');
    const favBtn = el('button', 'fav-btn');
    favBtn.type = 'button';
    favBtn.dataset.favId = String(m.id);
    setFavoriteButtonState(favBtn, favoriteIds.has(Number(m.id)));
    favBtn.addEventListener('click', () => toggleFavorite(m.id, favBtn));
    detailActions.append(favBtn);

    content.replaceChildren(cover(m), el('h2', '', m.judul), tags, detailActions, el('p', 'muted', m.deskripsi || 'Belum ada deskripsi.'));
  } catch (e) { if (marker === detailId) content.textContent = e.message; }
}

loadCatalog();
