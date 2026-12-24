let currentPage = 1, currentType = '', currentSearch = '', lastPage = 1, requestId = 0;
const grid = document.querySelector('#favorites-grid');
const statusEl = document.querySelector('#favorites-status');
const detail = document.querySelector('#detail');

async function removeFavorite(mediaId, button) {
  busy(button, true, 'Menghapus…');
  try {
    await apiFetch('/favorites/' + encodeURIComponent(mediaId), { method: 'DELETE', protectedRoute: true });
    if (detail.open) detail.close();
    showStatus(statusEl, 'Media dihapus dari favorit.', 'success');
    await loadFavorites(false);
  } catch (e) {
    if (e.status !== 401) {
      showStatus(statusEl, e.message, 'error');
      busy(button, false);
    }
  }
}

function favoriteCard(item) {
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
  const removeBtn = el('button', 'fav-btn', '♥ Hapus Favorit');
  removeBtn.type = 'button';
  removeBtn.setAttribute('aria-pressed', 'true');
  removeBtn.addEventListener('click', () => removeFavorite(item.id, removeBtn));
  actions.append(removeBtn);

  card.append(openBtn, actions);
  return card;
}

async function loadFavorites(clearNotice = true) {
  const id = ++requestId;
  grid.replaceChildren();
  if (clearNotice) showStatus(statusEl, 'Memuat daftar favorit…');
  document.querySelector('#pager').hidden = true;
  try {
    const query = new URLSearchParams({ page: currentPage, per_page: 12, search: currentSearch, tipe: currentType });
    const { items, last, total } = listResponse(await apiFetch('/favorites?' + query, { protectedRoute: true }));
    if (id !== requestId) return;
    if (!items.length && currentPage > 1) {
      currentPage--;
      return loadFavorites(clearNotice);
    }
    lastPage = last;
    document.querySelector('#count').textContent = total + ' media favorit tersimpan';
    if (!items.length) {
      const box = el('div', 'empty');
      box.append(el('p', '', currentSearch || currentType ? 'Tidak ada media favorit yang cocok dengan filter.' : 'Belum ada media favorit. Simpan judul dari katalog utama terlebih dahulu.'));
      const cta = el('a', 'btn small', 'Jelajahi katalog');
      cta.href = 'index.html';
      box.append(cta);
      grid.append(box);
    } else {
      for (const item of items) grid.append(favoriteCard(item));
    }
    document.querySelector('#pager').hidden = last <= 1;
    document.querySelector('#page-label').textContent = currentPage + ' / ' + last;
    document.querySelector('#prev').disabled = currentPage <= 1;
    document.querySelector('#next').disabled = currentPage >= last;
    if (clearNotice) showStatus(statusEl, '');
  } catch (e) {
    if (id === requestId && e.status !== 401) {
      showStatus(statusEl, e.message, 'error');
      const retry = el('button', 'btn secondary small', 'Coba lagi');
      retry.onclick = () => loadFavorites(true);
      grid.append(retry);
    }
  }
}

document.querySelector('#filters').addEventListener('click', event => {
  const button = event.target.closest('button[data-type]'); if (!button) return;
  currentType = button.dataset.type; currentPage = 1;
  document.querySelectorAll('#filters button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  loadFavorites(true);
});
document.querySelector('#search-form').addEventListener('submit', e => {
  e.preventDefault();
  currentSearch = e.target.elements.search.value.trim();
  currentPage = 1;
  loadFavorites(true);
});
document.querySelector('#prev').onclick = () => { if (currentPage > 1) { currentPage--; loadFavorites(true); } };
document.querySelector('#next').onclick = () => { if (currentPage < lastPage) { currentPage++; loadFavorites(true); } };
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
    const removeBtn = el('button', 'fav-btn', '♥ Hapus dari Favorit');
    removeBtn.type = 'button';
    removeBtn.setAttribute('aria-pressed', 'true');
    removeBtn.addEventListener('click', () => removeFavorite(m.id, removeBtn));
    detailActions.append(removeBtn);

    content.replaceChildren(cover(m), el('h2', '', m.judul), tags, detailActions, el('p', 'muted', m.deskripsi || 'Belum ada deskripsi.'));
  } catch (e) { if (marker === detailId) content.textContent = e.message; }
}

(async () => {
  if (!(await requireAuth('Masuk untuk melihat daftar favoritmu.'))) return;
  renderNavigation();
  await loadFavorites(true);
})();
