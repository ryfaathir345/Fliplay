@extends('flipplay-layout')

@section('title', 'Katalog Film, Anime & Komik')

@section('content')
    <section class="feature" aria-labelledby="feature-title">
        <img class="feature-image" id="feature-image" src="{{ asset('images/program/jakarta-storm.webp') }}" data-fallback-src="{{ asset('images/flipplay-cinema.webp') }}" alt="" width="1599" height="900" fetchpriority="high">
        <div class="container feature-inner">
            <div class="feature-copy" aria-live="polite">
                <p class="feature-label">Sorotan katalog</p>
                <h1 id="feature-title">Katalog FlipPlay</h1>
                <p class="feature-meta" id="feature-meta" hidden>
                    <span id="feature-genres"></span>
                    <span class="feature-score" id="feature-score"></span>
                </p>
                <p class="feature-description" id="feature-description">Jelajahi film, anime, manga, manhwa, dan komik dalam satu katalog.</p>
            </div>
            <div class="feature-actions">
                <button class="btn-primary" id="feature-detail" type="button" hidden><span class="info-icon" aria-hidden="true">i</span> Lihat detail</button>
                <a class="btn-secondary feature-browse" href="#now-showing"><span aria-hidden="true">↓</span> Jelajahi katalog</a>
            </div>
            <div class="feature-navigation" id="feature-navigation" role="group" aria-label="Pilihan sorotan" hidden></div>
        </div>
    </section>

    <section id="now-showing" class="container catalog-section" aria-labelledby="catalog-title" tabindex="-1">
        <div class="catalog-heading">
            <h2 id="catalog-title">Pilihan FlipPlay</h2>
            <div class="catalog-tools">
                <details class="catalog-filter" id="catalog-filter">
                    <summary>Filter <span aria-hidden="true">⌄</span></summary>
                    <div class="catalog-controls">
                        <div class="filter-pills" id="category-filters" role="group" aria-label="Filter kategori"></div>
                        <label class="sort-box">
                            <span>Urutkan</span>
                            <select id="catalog-sort" disabled>
                                <option value="terbaru">Terbaru</option>
                                <option value="rating">Rating tertinggi</option>
                                <option value="judul">Judul A–Z</option>
                            </select>
                        </label>
                    </div>
                </details>
            </div>
        </div>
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
            @foreach (['screen' => 'Film & Anime', 'rating' => 'Rating tertinggi', 'reading' => 'Manga, Manhwa & Komik'] as $shelf => $label)
                <section class="catalog-shelf" data-shelf="{{ $shelf }}" aria-labelledby="shelf-title-{{ $shelf }}" hidden>
                    <div class="shelf-heading">
                        <h3 id="shelf-title-{{ $shelf }}">{{ $label }}</h3>
                        <div class="shelf-controls" hidden>
                            <button class="step-button" data-rail-prev type="button" aria-controls="rail-{{ $shelf }}" aria-label="Geser {{ $label }} ke kiri">‹</button>
                            <button class="step-button" data-rail-next type="button" aria-controls="rail-{{ $shelf }}" aria-label="Geser {{ $label }} ke kanan">›</button>
                        </div>
                    </div>
                    <div class="poster-rail {{ $shelf === 'rating' ? 'poster-rail--portrait' : 'poster-rail--wide' }}" id="rail-{{ $shelf }}"></div>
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
            <section class="detail-related" aria-labelledby="related-title" hidden>
                <h3 id="related-title">Judul terkait</h3>
                <div class="related-grid"></div>
            </section>
        </div>
    </dialog>
@endsection

@section('script')
    <script type="module" src="{{ asset('js/flipplay-catalog.js') }}"></script>
@endsection
