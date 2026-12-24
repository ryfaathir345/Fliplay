let currentPage = 1, currentType = '', currentSearch = '', lastPage = 1, requestId = 0;
const catalog = document.querySelector('#catalog');
const statusEl = document.querySelector('#catalog-status');
const detail = document.querySelector('#detail');
function mediaCard(item) {
  const card = el('button','media-card');
  card.type = 'button'; card.append(cover(item));
  const meta = el('div','card-meta'), top = el('div','card-top');
  top.append(el('span','pill',item.tipe || 'Media'),el('span','rating',item.rating == null ? '—' : '★ ' + item.rating));
  meta.append(top,el('h3','',item.judul),el('p','',[item.tahun,item.genre].filter(Boolean).join(' · ')));
  card.append(meta); card.addEventListener('click',() => showDetail(item.id)); return card;
}
async function loadCatalog() {
  const id = ++requestId; catalog.replaceChildren();
  showStatus(statusEl,'Memuat katalog…'); document.querySelector('#pager').hidden = true;
  try {
    const query = new URLSearchParams({page:currentPage,per_page:12,search:currentSearch,tipe:currentType});
    const {items,last,total} = listResponse(await apiFetch('/media?' + query));
    if (id !== requestId) return;
    lastPage = last; document.querySelector('#count').textContent = total + ' media ditemukan';
    if (!items.length) catalog.append(el('div','empty','Belum ada media yang cocok. Coba kata kunci lain.'));
    for (const item of items) catalog.append(mediaCard(item));
    if (items.length && !currentType && !currentSearch && currentPage === 1) {
      const box = document.querySelector('#featured'); const media = items[0];
      const featureText = el('div','feature-text','Pilihan katalog');
      featureText.append(el('strong','',media.judul),el('span','',media.tipe + ' · ' + media.tahun));
      box.replaceChildren(cover(media,'feature-card'),featureText);
    }
    document.querySelector('#pager').hidden = last === 1;
    document.querySelector('#page-label').textContent = currentPage + ' / ' + last;
    document.querySelector('#prev').disabled = currentPage <= 1;
    document.querySelector('#next').disabled = currentPage >= last;
    showStatus(statusEl,'');
  } catch(e) { if(id === requestId) { showStatus(statusEl,e.message,'error'); const retry = el('button','btn secondary small','Coba lagi'); retry.onclick = loadCatalog; catalog.append(retry); } }
}
document.querySelector('#filters').addEventListener('click', event => {
  const button = event.target.closest('button[data-type]'); if (!button) return;
  currentType = button.dataset.type; currentPage = 1;
  document.querySelectorAll('#filters button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  loadCatalog();
});
document.querySelector('#search-form').addEventListener('submit',e=>{ e.preventDefault(); currentSearch=e.target.elements.search.value.trim(); currentPage=1; loadCatalog(); });
document.querySelector('#prev').onclick = () => {if(currentPage>1){currentPage--;loadCatalog();}};
document.querySelector('#next').onclick = () => {if(currentPage<lastPage){currentPage++;loadCatalog();}};
document.querySelector('#close-detail').onclick = () => detail.close();
let detailId = 0;
async function showDetail(id) {
  const marker = ++detailId, content = document.querySelector('#detail-content');
  content.textContent = 'Memuat detail…'; detail.showModal();
  try {
    const data = await apiFetch('/media/' + encodeURIComponent(id)); if(marker !== detailId) return;
    const m = data.data || data; const tags=el('div','detail-tags');
    for(const tag of [m.tipe,m.genre,m.tahun,m.rating != null ? '★ '+m.rating : null,m.status,m.episode ? m.episode+' episode' : null,m.chapter ? m.chapter+' chapter':null,m.studio,m.penulis,m.network].filter(Boolean)) tags.append(el('span','pill',tag));
    content.replaceChildren(cover(m),el('h2','',m.judul),tags,el('p','muted',m.deskripsi || 'Belum ada deskripsi.'));
  } catch(e) { if(marker === detailId) content.textContent = e.message; }
}
loadCatalog();
