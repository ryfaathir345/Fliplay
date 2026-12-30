import { apiFetch, feedback, goToLogin, refreshSession, renderCover, showFieldErrors } from './flipplay-client.js';
import { editorialArtwork } from './flipplay-artwork.js';

const endpoint = 'creator-studio/contents';
const access = document.querySelector('#studio-access');
const retry = document.querySelector('#studio-retry');
const studio = document.querySelector('#studio-content');
const form = document.querySelector('#content-form');
const formTitle = document.querySelector('#form-title');
const formFeedback = document.querySelector('#form-feedback');
const submit = form.querySelector('[type="submit"]');
const newContent = document.querySelector('#new-content');
const cancelEdit = document.querySelector('#cancel-edit');
const thumbnailHelp = document.querySelector('#studio-thumbnail-help');
const coverPreview = document.querySelector('#studio-cover-preview');
const coverInput = form.elements.thumbnail;
const list = document.querySelector('#studio-list');
const listFeedback = document.querySelector('#studio-list-feedback');
const itemTemplate = document.querySelector('#studio-item');
const categorySelect = form.elements.category_id;
const coverInstructions = thumbnailHelp.textContent;
let contents = [];
let editingId = null;
let coverObjectUrl = '';
let savedCover = '';

function previewCover() {
    if (coverObjectUrl) {
        URL.revokeObjectURL(coverObjectUrl);
        coverObjectUrl = '';
    }

    const file = coverInput.files[0];
    if (file) {
        if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 10 * 1024 * 1024) {
            coverObjectUrl = URL.createObjectURL(file);
        }
        coverPreview.onload = () => { coverPreview.hidden = false; };
        coverPreview.hidden = true;
        if (coverObjectUrl) {
            coverPreview.src = coverObjectUrl;
        } else {
            coverPreview.removeAttribute('src');
        }
        return;
    }

    renderCover(coverPreview, savedCover);
}

function resetEditor() {
    editingId = null;
    savedCover = '';
    form.reset();
    previewCover();
    showFieldErrors(form);
    formTitle.textContent = 'Tambah konten';
    submit.textContent = 'Simpan konten';
    thumbnailHelp.textContent = coverInstructions;
    cancelEdit.hidden = true;
}

function editContent(item) {
    resetEditor();
    editingId = item.id;
    const fields = ['title', 'creator_name', 'genre', 'synopsis', 'release_year', 'total_episodes_or_chapters', 'rating', 'status'];
    for (const field of fields) {
        form.elements[field].value = item[field] ?? '';
    }
    categorySelect.value = item.category?.id ?? '';
    form.elements.is_published.checked = Boolean(item.is_published);
    formTitle.textContent = 'Edit konten';
    submit.textContent = 'Simpan perubahan';
    if (item.thumbnail_url) {
        savedCover = item.thumbnail_url;
        previewCover();
        thumbnailHelp.textContent = `Pilih file baru untuk mengganti cover. ${coverInstructions}`;
    }
    cancelEdit.hidden = false;
    feedback(formFeedback);
    form.elements.namedItem('title').focus();
}

function renderList() {
    const rows = contents.map((item) => {
        const row = itemTemplate.content.firstElementChild.cloneNode(true);
        row.querySelector('[data-title]').textContent = item.title;
        row.querySelector('[data-category]').textContent = item.category?.name ?? 'Konten';
        const publication = row.querySelector('[data-publication]');
        publication.textContent = item.is_published ? 'Terbit' : 'Draf';
        publication.dataset.state = item.is_published ? 'published' : 'draft';
        renderCover(row.querySelector('img'), item.thumbnail_url || editorialArtwork(item), row.querySelector('.studio-cover span'));
        const edit = row.querySelector('button');
        edit.setAttribute('aria-label', `Edit ${item.title}`);
        edit.addEventListener('click', () => editContent(item));
        return row;
    });
    list.replaceChildren(...rows);
    feedback(listFeedback, contents.length ? '' : 'Belum ada konten. Tambahkan konten pertama lewat formulir.');
}

async function openStudio() {
    retry.hidden = true;
    feedback(access, 'Memeriksa akses…');
    try {
        const user = await refreshSession({ required: true });
        if (user?.role !== 'creator') {
            goToLogin('forbidden', { returnToStudio: true });
            return;
        }

        feedback(access, 'Memuat konten dan kategori…');
        const [studioContents, categories] = await Promise.all([
            apiFetch(endpoint, { authenticated: true }),
            apiFetch('categories'),
        ]);
        for (const item of categories.data) {
            categorySelect.add(new Option(item.name, item.id));
        }
        contents = studioContents.data;
        renderList();
        feedback(access);
        studio.hidden = false;
    } catch (error) {
        if (error.status === 401) {
            return;
        }
        if (error.status === 403) {
            goToLogin('forbidden', { returnToStudio: true });
            return;
        }
        feedback(access, error.message, 'error');
        retry.hidden = false;
    }
}

newContent.addEventListener('click', () => {
    if (editingId !== null) {
        resetEditor();
        feedback(formFeedback);
    }
    form.elements.namedItem('title').focus();
});
coverInput.addEventListener('change', previewCover);

cancelEdit.addEventListener('click', () => {
    resetEditor();
    feedback(formFeedback);
    form.elements.namedItem('title').focus();
});

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) {
        return;
    }

    const body = new FormData(form);
    const isEditing = editingId !== null;
    const target = isEditing ? `${endpoint}/${editingId}` : endpoint;
    if (isEditing) {
        body.set('_method', 'PATCH');
    }
    if (!form.elements.thumbnail.files.length) {
        body.delete('thumbnail');
    }
    body.set('is_published', form.elements.is_published.checked ? '1' : '0');

    showFieldErrors(form);
    submit.disabled = true;
    newContent.disabled = true;
    cancelEdit.disabled = true;
    form.querySelector('fieldset').disabled = true;
    const editButtons = list.querySelectorAll('button');
    editButtons.forEach((button) => { button.disabled = true; });
    feedback(formFeedback, 'Menyimpan konten…');

    let firstInvalidField;
    try {
        const { data } = await apiFetch(target, { method: 'POST', body, authenticated: true });
        contents = isEditing ? contents.map((item) => item.id === data.id ? data : item) : [data, ...contents];
        renderList();
        resetEditor();
        feedback(formFeedback, isEditing ? 'Perubahan konten tersimpan.' : 'Konten baru berhasil disimpan.', 'success');
    } catch (error) {
        feedback(formFeedback, error.message, 'error');
        firstInvalidField = showFieldErrors(form, error.fields);
    } finally {
        submit.disabled = false;
        newContent.disabled = false;
        cancelEdit.disabled = false;
        form.querySelector('fieldset').disabled = false;
        editButtons.forEach((button) => { button.disabled = false; });
        firstInvalidField?.focus();
    }
});

retry.addEventListener('click', openStudio);
openStudio();
