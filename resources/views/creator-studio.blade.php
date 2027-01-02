@extends('flipplay-layout')

@section('title', 'Creator Studio')

@section('content')
    <section class="container studio-page">
        <p id="studio-access" class="feedback" role="status">Memeriksa akses…</p>
        <button type="button" class="btn-secondary" id="studio-retry" hidden>Coba lagi</button>
        <div id="studio-content" hidden>
            <header class="studio-heading">
                <div>
                    <h1>Creator Studio</h1>
                    <p>Kelola konten dan cover yang tampil di katalog FlipPlay.</p>
                </div>
                <div class="heading-actions">
                    <a class="btn-secondary" href="{{ route('home') }}#now-showing">Lihat katalog</a>
                    <button type="button" class="btn-primary" id="new-content">Tambah konten <span aria-hidden="true">↓</span></button>
                </div>
            </header>
            <div class="studio-grid">
                <section class="panel studio-library" aria-labelledby="my-contents">
                    <h2 id="my-contents">Konten saya</h2>
                    <p id="studio-list-feedback" class="feedback" role="status" hidden></p>
                    <ul id="studio-list" class="studio-list"></ul>
                </section>
                <section class="panel studio-editor" aria-labelledby="form-title">
                    <h2 id="form-title">Tambah konten</h2>
                    <form id="content-form" novalidate>
                        <fieldset class="content-fields">
                            <div class="field">
                                <label for="studio-title">Judul</label>
                                <input id="studio-title" name="title" required aria-describedby="studio-title-error">
                                <span id="studio-title-error" class="field-error" data-error-for="title" hidden></span>
                            </div>
                            <div class="field-row">
                                <div class="field">
                                    <label for="studio-category">Kategori</label>
                                    <select id="studio-category" name="category_id" required aria-describedby="studio-category-error">
                                        <option value="">Pilih kategori</option>
                                    </select>
                                    <span id="studio-category-error" class="field-error" data-error-for="category_id" hidden></span>
                                </div>
                                <div class="field">
                                    <label for="studio-status">Status</label>
                                    <select id="studio-status" name="status" aria-describedby="studio-status-error">
                                        <option value="ongoing">Berlangsung</option>
                                        <option value="completed">Selesai</option>
                                        <option value="upcoming">Akan datang</option>
                                    </select>
                                    <span id="studio-status-error" class="field-error" data-error-for="status" hidden></span>
                                </div>
                            </div>
                            <div class="field-row">
                                <div class="field">
                                    <label for="studio-creator">Kreator atau studio</label>
                                    <input id="studio-creator" name="creator_name" required aria-describedby="studio-creator-error">
                                    <span id="studio-creator-error" class="field-error" data-error-for="creator_name" hidden></span>
                                </div>
                                <div class="field">
                                    <label for="studio-genre">Genre</label>
                                    <input id="studio-genre" name="genre" required aria-describedby="studio-genre-error">
                                    <span id="studio-genre-error" class="field-error" data-error-for="genre" hidden></span>
                                </div>
                            </div>
                            <div class="field">
                                <label for="studio-synopsis">Sinopsis</label>
                                <textarea id="studio-synopsis" name="synopsis" rows="3" aria-describedby="studio-synopsis-error"></textarea>
                                <span id="studio-synopsis-error" class="field-error" data-error-for="synopsis" hidden></span>
                            </div>
                            <div class="field-row metadata-fields">
                                <div class="field">
                                    <label for="studio-year">Tahun rilis</label>
                                    <input id="studio-year" name="release_year" type="number" min="1900" max="2100" aria-describedby="studio-year-error">
                                    <span id="studio-year-error" class="field-error" data-error-for="release_year" hidden></span>
                                </div>
                                <div class="field">
                                    <label for="studio-episodes">Episode / bab</label>
                                    <input id="studio-episodes" name="total_episodes_or_chapters" type="number" min="1" value="1" aria-describedby="studio-episodes-error">
                                    <span id="studio-episodes-error" class="field-error" data-error-for="total_episodes_or_chapters" hidden></span>
                                </div>
                                <div class="field">
                                    <label for="studio-rating">Rating (0–10)</label>
                                    <input id="studio-rating" name="rating" type="number" min="0" max="10" step="0.01" value="0" aria-describedby="studio-rating-error">
                                    <span id="studio-rating-error" class="field-error" data-error-for="rating" hidden></span>
                                </div>
                            </div>
                            <div class="field file-field">
                                <label for="studio-thumbnail">Cover</label>
                                <input id="studio-thumbnail" name="thumbnail" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="studio-thumbnail-help studio-thumbnail-error">
                                <span id="studio-thumbnail-help" class="field-hint">JPG, PNG, atau WebP. Maksimal 10 MB.</span>
                                <span id="studio-thumbnail-error" class="field-error" data-error-for="thumbnail" hidden></span>
                                <img id="studio-cover-preview" class="cover-preview" alt="Pratinjau cover" hidden>
                            </div>
                            <label class="checkbox-field">
                                <input type="checkbox" name="is_published" value="1" checked aria-describedby="studio-published-error">
                                Publikasikan di katalog
                            </label>
                            <span id="studio-published-error" class="field-error" data-error-for="is_published" hidden></span>
                        </fieldset>
                        <p id="form-feedback" class="feedback" role="status" hidden></p>
                        <div class="form-actions">
                            <button class="btn-primary" type="submit">Simpan konten</button>
                            <button class="btn-secondary" type="button" id="cancel-edit" hidden>Batal edit</button>
                        </div>
                    </form>
                </section>
            </div>

            <section class="panel studio-reviews" id="studio-reviews" aria-labelledby="studio-reviews-title">
                <div class="studio-reviews-header">
                    <div>
                        <h2 id="studio-reviews-title">Ulasan Masuk</h2>
                        <p class="studio-reviews-subtitle">Pantau ulasan pengguna pada konten Anda dan kirim balasan resmi.</p>
                    </div>
                    <div class="studio-reviews-controls">
                        <div class="filter-pills" id="studio-review-filters" role="group" aria-label="Filter status balasan ulasan">
                            <button type="button" class="filter-btn active" data-review-filter="" aria-pressed="true">Semua</button>
                            <button type="button" class="filter-btn" data-review-filter="unreplied" aria-pressed="false">Belum dibalas</button>
                            <button type="button" class="filter-btn" data-review-filter="replied" aria-pressed="false">Sudah dibalas</button>
                        </div>
                        <p id="studio-reviews-count" class="result-count" role="status"></p>
                    </div>
                </div>
                <p id="studio-reviews-feedback" class="feedback" role="status" hidden></p>
                <ul id="studio-reviews-list" class="studio-review-list"></ul>
            </section>
        </div>
    </section>

    <template id="studio-item">
        <li class="studio-item">
            <div class="studio-cover"><span aria-hidden="true">▧</span><img alt="" hidden></div>
            <div>
                <strong data-title></strong>
                <p data-category></p>
            </div>
            <span class="publication" data-publication></span>
            <button type="button" class="btn-secondary">Edit</button>
        </li>
    </template>

    <template id="studio-review-item">
        <li class="studio-review-item">
            <div class="studio-review-head">
                <div class="studio-review-meta">
                    <span class="collection-category" data-review-content></span>
                    <strong data-review-author></strong>
                    <span class="poster-rating" data-review-rating></span>
                    <time class="review-date" data-review-date></time>
                </div>
                <span class="publication" data-review-status></span>
            </div>
            <p class="review-comment" data-review-comment></p>
            <form class="studio-review-reply-form" novalidate>
                <div class="field">
                    <label data-reply-label>Balasan Kreator</label>
                    <textarea name="creator_reply" rows="2" minlength="2" maxlength="1000" required placeholder="Tulis balasan Anda untuk ulasan ini…"></textarea>
                </div>
                <div class="studio-review-reply-actions">
                    <button type="submit" class="btn-secondary" data-reply-submit>Kirim balasan</button>
                    <time class="review-date" data-replied-at hidden></time>
                </div>
                <p class="feedback studio-review-item-feedback" role="status" data-reply-feedback hidden></p>
            </form>
        </li>
    </template>
@endsection

@section('script')
    <script type="module" src="{{ asset('js/flipplay-studio.js') }}"></script>
@endsection
