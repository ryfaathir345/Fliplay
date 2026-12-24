const studio = document.querySelector('#studio-region'), guard = document.querySelector('#guard-status');
const form = document.querySelector('#media-form'), saveButton = document.querySelector('#save-btn'), formStatus = document.querySelector('#form-status');
const list = document.querySelector('#studio-list'), listStatus = document.querySelector('#list-status');
let editing = null, page = 1, maxPage = 1, previewUrl = null;
async function start() {
  try { if (!await requireCreator()) return; guard.hidden = true; studio.hidden = false; renderNavigation(); await loadStudio(); }
  catch (error) { showStatus(guard,error.message,'error'); const retry = el('button','btn small secondary','Coba lagi'); retry.onclick = () => location.reload(); guard.append(' ',retry); }
}
function resetForm() {
  editing = null; form.reset(); clearErrors(form); setPreview(null);
  document.querySelector('#form-title').textContent='Tambah media';
  saveButton.textContent='Simpan media'; document.querySelector('#cancel-edit').hidden=true;
}
function setPreview(src) {
  const preview = document.querySelector('#preview');
  if (previewUrl) {URL.revokeObjectURL(previewUrl); previewUrl=null;}
  if(src){preview.src=src; preview.hidden=false;}else{preview.removeAttribute('src');preview.hidden=true;}
}
form.elements.file_path.addEventListener('change',()=>{
  const file=form.elements.file_path.files[0]; setPreview(null);
  if(file && file.type.startsWith('image/')) { previewUrl=URL.createObjectURL(file); document.querySelector('#preview').src=previewUrl; document.querySelector('#preview').hidden=false;}
});
document.querySelector('#cancel-edit').onclick=()=>{resetForm();showStatus(formStatus,'');};
function editMedia(item) {
  resetForm(); editing=item.id;
  for(const name of ['judul','tipe','tahun','rating','genre','status','episode','chapter','studio','penulis','network','deskripsi']) form.elements[name].value=item[name]??'';
  if(item.file_url && /^https?:\/\//i.test(item.file_url)) setPreview(item.file_url);
  document.querySelector('#form-title').textContent='Edit media';
  saveButton.textContent='Simpan perubahan'; document.querySelector('#cancel-edit').hidden=false;
  form.scrollIntoView({behavior:'smooth',block:'start'}); form.elements.judul.focus({preventScroll:true});
}
async function removeMedia(item,button) {
  if(!confirm('Hapus "' + item.judul + '" dari katalog?'))return;
  busy(button,true,'Menghapus…'); showStatus(listStatus,'Menghapus media…');
  try {
    await apiFetch(CREATOR_PATH+'/'+item.id,{method:'DELETE',protectedRoute:true});
    if(editing===item.id) resetForm();
    await loadStudio(); showStatus(listStatus,'Media berhasil dihapus.','success');
  }catch(error){showStatus(listStatus,error.message,'error');busy(button,false);}
}
function studioRow(item) {
  const row=el('article','studio-item');row.append(cover(item));
  const info=el('div');info.append(el('strong','',item.judul),el('small','',[item.tipe,item.tahun].filter(Boolean).join(' · ')));
  const actions=el('div','studio-buttons');
  const edit=el('button','btn secondary small','Edit'),del=el('button','btn danger small','Hapus');
  edit.onclick=()=>editMedia(item);del.onclick=()=>removeMedia(item,del);
  actions.append(edit,del);row.append(info,actions);return row;
}
async function loadStudio() {
  showStatus(listStatus,'Memuat daftar media…'); list.replaceChildren(); document.querySelector('#studio-pager').hidden=true;
  try {
    const result=listResponse(await apiFetch(CREATOR_PATH+'?per_page=10&page='+page,{protectedRoute:true}));
    if(!result.items.length && page>1){page--;return loadStudio();}
    maxPage=result.last;document.querySelector('#studio-total').textContent=result.total;
    result.items.forEach(item=>list.append(studioRow(item)));
    if(!result.items.length)list.append(el('div','empty','Belum ada media. Tambahkan media pertamamu.'));
    document.querySelector('#studio-pager').hidden=maxPage<=1;
    document.querySelector('#studio-page').textContent=page+' / '+maxPage;
    document.querySelector('#studio-prev').disabled=page<=1;document.querySelector('#studio-next').disabled=page>=maxPage;
    showStatus(listStatus,'');
  } catch(error){showStatus(listStatus,error.message,'error');const retry=el('button','btn secondary small','Coba lagi');retry.onclick=loadStudio;list.append(retry);}
}
document.querySelector('#studio-prev').onclick=()=>{if(page>1){page--;loadStudio();}};
document.querySelector('#studio-next').onclick=()=>{if(page<maxPage){page++;loadStudio();}};
form.addEventListener('submit',async event=>{
  event.preventDefault();clearErrors(form);showStatus(formStatus,'');
  const payload=new FormData(form);
  if(!form.elements.file_path.files.length)payload.delete('file_path');
  // Omit blank optional numeric/status fields for compatibility with the existing Modul 5 schema.
  for(const key of ['rating','episode','chapter','status'])if(payload.get(key)==='')payload.delete(key);
  const wasEditing=editing!==null;
  if(wasEditing)payload.set('_method','PATCH'); // Laravel multipart method spoofing.
  busy(saveButton,true,'Menyimpan…');
  try{
    await apiFetch(CREATOR_PATH+(wasEditing?'/'+editing:''),{method:'POST',body:payload,protectedRoute:true});
    busy(saveButton,false);resetForm();showStatus(formStatus,wasEditing?'Perubahan tersimpan.':'Media berhasil ditambahkan.','success');
    page=1;await loadStudio();
  }catch(error){fieldErrors(form,error.errors);showStatus(formStatus,error.message,'error');busy(saveButton,false);}
});
start();
