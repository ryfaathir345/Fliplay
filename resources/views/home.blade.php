@extends('flipplay-layout')

@section('title', 'Katalog Film, Anime & Komik')

@section('content')
    <section class="feature" aria-labelledby="feature-title">
        <img class="feature-image" id="feature-image" src="{{ asset('images/program/jakarta-storm.webp') }}" data-fallback-src="{{ asset('images/flipplay-cinema.webp') }}" alt="" width="1599" height="900" fetchpriority="high">
        <div class="container feature-inner">
            <div class="feature-copy" aria-live="polite">
                <p class="feature-label" id="feature-context">Sorotan katalog</p>
                <p class="feature-meta" id="feature-meta" hidden>
                    <span class="feature-score" id="feature-score"></span>
                    <span id="feature-genres"></span>
                </p>
                <h1 id="feature-title">Katalog FlipPlay</h1>
                <p class="feature-description" id="feature-description">Jelajahi film, anime, manga, manhwa, dan komik dalam satu katalog.</p>
            </div>
            <div class="feature-actions">
                <button class="btn-primary" id="feature-detail" type="button" hidden>Lihat detail <span aria-hidden="true">↗</span></button>
                <a class="feature-browse" href="#now-showing">Jelajahi katalog <span aria-hidden="true">↓</span></a>
            </div>
            <div class="feature-navigation" id="feature-navigation" role="group" aria-label="Pilihan sorotan" hidden></div>
        </div>
    </section>

    <section id="now-showing" class="container catalog-section" aria-labelledby="catalog-title" tabindex="-1">
        <h2 id="catalog-title" class="sr-only">Katalog FlipPlay</h2>
        <div class="catalog-heading">
            <div class="filter-pills catalog-chips" id="category-filters" role="group" aria-label="Kategori"></div>
            <label class="sort-box">
                <span>Urutkan</span>
                <select id="catalog-sort" disabled>
                    <option value="terbaru">Terbaru</option>
                    <option value="rating">Rating tertinggi</option>
                    <option value="judul">Judul A–Z</option>
                </select>
            </label>
        </div>
        <div id="genre-filters" class="genre-strip" role="group" aria-label="Filter genre"></div>
        <div class="catalog-status" hidden>
            <p id="catalog-count" class="result-count" role="status" hidden></p>
            <button id="catalog-clear" class="text-button" type="button" hidden>Reset filter</button>
        </div>
        <p id="catalog-feedback" class="feedback catalog-feedback" role="status">Memuat katalog…</p>
        <button type="button" class="btn-secondary" id="catalog-retry" hidden>Coba lagi</button>
        <div class="poster-grid poster-loading" id="catalog-loading" aria-hidden="true">
            @for ($index = 0; $index < 6; $index++)
                <span></span>
            @endfor
        </div>
        <div class="poster-grid" id="poster-grid" aria-busy="true"></div>
        <div id="catalog-shelves" class="catalog-shelves" hidden>
            @foreach (['rating' => 'Rating tertinggi', 'latest' => 'Baru ditambahkan'] as $shelf => $label)
                <section class="catalog-shelf" data-shelf="{{ $shelf }}" aria-labelledby="shelf-title-{{ $shelf }}" hidden>
                    <div class="shelf-heading">
                        <h3 id="shelf-title-{{ $shelf }}">{{ $label }}</h3>
                        <div class="shelf-controls" hidden>
                            <button class="step-button" data-rail-prev type="button" aria-controls="rail-{{ $shelf }}" aria-label="Geser {{ $label }} ke kiri">‹</button>
                            <button class="step-button" data-rail-next type="button" aria-controls="rail-{{ $shelf }}" aria-label="Geser {{ $label }} ke kanan">›</button>
                        </div>
                    </div>
                    <div class="poster-rail poster-rail--portrait" id="rail-{{ $shelf }}"></div>
                </section>
            @endforeach
        </div>
        <noscript><p class="feedback">Aktifkan JavaScript untuk menggunakan katalog FlipPlay.</p></noscript>
    </section>

    <template id="poster-template">
        <button type="button" class="poster-card">
            <span class="poster-art">
                <img alt="" decoding="async" hidden>
                <span class="poster-fallback" aria-hidden="true">FlipPlay</span>
            </span>
            <span class="poster-info">
                <strong class="poster-title" data-value="title"></strong>
                <span class="poster-meta">
                    <span data-value="year"></span>
                    <span class="poster-rating" data-value="rating"></span>
                    <span data-value="category"></span>
                </span>
            </span>
        </button>
    </template>

    <dialog class="detail-dialog" id="content-detail" aria-labelledby="detail-title">
        <form class="detail-close" method="dialog">
            <button type="submit" aria-label="Tutup" autofocus><span aria-hidden="true">×</span></button>
        </form>
        <header class="detail-hero">
            <div class="poster-art detail-backdrop">
                <img alt="" decoding="async" hidden>
                <span class="poster-fallback" aria-hidden="true" hidden></span>
            </div>
            <div class="detail-hero-copy">
                <p class="eyebrow" data-value="category"></p>
                <h2 id="detail-title" data-value="title" tabindex="-1"></h2>
                <div class="detail-badges">
                    <span class="detail-score" data-value="rating"></span>
                    <span data-value="year" hidden></span>
                    <span data-value="status" hidden></span>
                </div>
            </div>
        </header>
        <div class="detail-body">
            <div class="detail-info">
                <div>
                    <h3>Sinopsis</h3>
                    <p class="detail-synopsis" data-value="synopsis"></p>
                    <a class="btn-secondary" data-cover-link target="_blank" rel="noopener" hidden>Buka cover <span aria-hidden="true">↗</span></a>
                    <small class="detail-art-credit" hidden>Ilustrasi editorial FlipPlay</small>
                </div>
                <dl class="detail-credits">
                    <div><dt>Kreator</dt><dd data-value="creator"></dd></div>
                    <div><dt>Genre</dt><dd data-value="genre"></dd></div>
                    <div data-detail-parts hidden><dt>Episode / bab</dt><dd data-value="parts"></dd></div>
                </dl>
            </div>
            <section class="detail-collection" id="detail-collection" aria-labelledby="detail-collection-title">
                <div class="detail-collection-header">
                    <h3 id="detail-collection-title">Koleksi pribadi</h3>
                    <span class="collection-badge" id="detail-collection-badge" hidden>Tersimpan di koleksi</span>
                </div>
                <div class="detail-collection-guest" id="detail-collection-guest">
                    <p>Masuk dengan akun pengguna untuk menyimpan judul ini ke koleksi pribadi Anda.</p>
                    <a class="btn-primary" href="{{ route('login', ['notice' => 'collection-required']) }}">Masuk untuk simpan ke koleksi <span aria-hidden="true">↗</span></a>
                </div>
                <p class="detail-collection-note" id="detail-collection-creator-note" hidden>
                    Akun kreator tidak dapat menambahkan konten ke koleksi. Fitur koleksi hanya tersedia untuk akun pengguna.
                </p>
                <form class="detail-collection-form" id="detail-collection-form" hidden novalidate>
                    <div class="collection-form-fields">
                        <div class="field">
                            <label for="detail-collection-status">Status</label>
                            <select id="detail-collection-status" name="status">
                                <option value="plan_to_consume">Rencana</option>
                                <option value="reading">Sedang dibaca</option>
                                <option value="watching">Sedang ditonton</option>
                                <option value="completed">Selesai</option>
                            </select>
                        </div>
                        <div class="field">
                            <label for="detail-collection-progress">Progres <span id="detail-collection-total" class="muted"></span></label>
                            <input id="detail-collection-progress" name="progress" type="number" min="0" value="0">
                        </div>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn-primary" id="detail-collection-submit">Tambah ke koleksi</button>
                        <button type="button" class="btn-danger" id="detail-collection-remove" hidden>Hapus dari koleksi</button>
                        <a class="btn-secondary" href="{{ route('collections') }}" id="detail-collection-manage" hidden>Lihat koleksi saya</a>
                    </div>
                </form>
                <p id="detail-collection-feedback" class="feedback" role="status" hidden></p>
            </section>
            <section class="detail-reviews" id="detail-reviews" aria-labelledby="detail-reviews-title">
                <div class="detail-reviews-header">
                    <h3 id="detail-reviews-title">Ulasan</h3>
                    <span class="reviews-summary-pill" id="detail-reviews-summary"></span>
                </div>
                <div class="detail-collection-guest" id="detail-review-guest">
                    <p>Masuk dengan akun pengguna untuk menulis ulasan pada judul ini.</p>
                    <a class="btn-secondary" href="{{ route('login', ['notice' => 'review-required']) }}">Masuk untuk mengulas <span aria-hidden="true">↗</span></a>
                </div>
                <div class="detail-collection-guest" id="detail-review-creator-note" hidden>
                    <p>Akun kreator dapat melihat dan membalas ulasan pengguna melalui Creator Studio.</p>
                    <a class="btn-secondary" href="{{ route('creator-studio') }}#studio-reviews">Buka Creator Studio <span aria-hidden="true">↗</span></a>
                </div>
                <form class="review-composer" id="detail-review-form" hidden novalidate>
                    <p class="review-composer-title" id="detail-review-form-title">Tulis ulasan Anda</p>
                    <div class="field">
                        <span class="field-label" id="detail-review-rating-label">Penilaian</span>
                        <div class="star-picker-row">
                            <div class="star-picker" id="detail-review-stars" role="radiogroup" aria-labelledby="detail-review-rating-label">
                                @for ($star = 1; $star <= 5; $star++)
                                    <button type="button" class="star-btn" role="radio" data-star="{{ $star }}" aria-checked="{{ $star === 5 ? 'true' : 'false' }}" aria-label="{{ $star }} dari 5 bintang">
                                        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
                                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                                        </svg>
                                    </button>
                                @endfor
                            </div>
                            <span class="star-picker-caption" id="detail-review-rating-caption">5 / 5 · Sangat bagus</span>
                        </div>
                        <input type="hidden" id="detail-review-rating" name="rating" value="5">
                    </div>
                    <div class="field">
                        <label for="detail-review-comment">Ulasan</label>
                        <textarea id="detail-review-comment" name="comment" rows="3" minlength="10" maxlength="500" required aria-describedby="detail-review-hint" placeholder="Bagikan pendapat Anda mengenai cerita, visual, atau alur judul ini (minimal 10 karakter)…"></textarea>
                        <span id="detail-review-hint" class="field-hint">0 / 500 karakter · minimal 10 karakter</span>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn-primary" id="detail-review-submit">Kirim ulasan</button>
                        <button type="button" class="btn-secondary" id="detail-review-cancel" hidden>Batal</button>
                    </div>
                </form>
                <p id="detail-review-feedback" class="feedback" role="status" hidden></p>
                <p id="detail-reviews-empty" class="review-empty" hidden>Belum ada ulasan untuk judul ini.</p>
                <ul class="review-list" id="detail-reviews-list"></ul>
                <div class="detail-reviews-footer" id="detail-reviews-footer" hidden>
                    <span class="result-count" id="detail-reviews-caption"></span>
                    <a class="btn-secondary" id="detail-reviews-all" href="#">Tampilkan semua ulasan <span aria-hidden="true">↗</span></a>
                </div>
            </section>
            <section class="detail-related" aria-labelledby="related-title" hidden>
                <h3 id="related-title">Judul terkait</h3>
                <div class="related-grid"></div>
            </section>
        </div>
    </dialog>

    <template id="review-item-template">
        <li class="review-item">
            <span class="review-avatar" data-avatar aria-hidden="true"></span>
            <div class="review-body">
                <div class="review-item-head">
                    <div class="review-author-group">
                        <strong class="review-author" data-author></strong>
                        <span class="review-own-badge" data-own-badge hidden>Ulasan Anda</span>
                        <time class="review-date" data-date></time>
                    </div>
                    <div class="review-stars-display" data-stars></div>
                </div>
                <p class="review-comment" data-comment></p>
                <div class="review-owner-actions" data-owner-actions hidden>
                    <button type="button" class="review-action-btn" data-edit-review>Edit ulasan</button>
                    <button type="button" class="review-action-btn review-action-btn--danger" data-delete-review>Hapus</button>
                </div>
                <div class="review-reply" data-reply-box hidden>
                    <div class="review-reply-head">
                        <span class="review-reply-badge">Balasan Kreator</span>
                        <time class="review-date" data-reply-date></time>
                    </div>
                    <p class="review-reply-text" data-reply-text></p>
                </div>
            </div>
        </li>
    </template>
@endsection

@section('script')
    <script type="module" src="{{ asset('js/flipplay-catalog.js') }}"></script>
@endsection
