@extends('flipplay-layout')

@section('title', 'Ulasan · ' . $content['title'])

@section('content')
    <section
        class="container studio-page reviews-page"
        id="reviews-page"
        data-content-id="{{ $content['id'] }}"
        data-content-slug="{{ $content['slug'] }}"
        data-content-category="{{ $content['category']['slug'] ?? '' }}"
        data-content-thumbnail="{{ $content['thumbnail_url'] ?? '' }}"
        aria-labelledby="reviews-page-title"
    >
        <nav class="reviews-breadcrumb" aria-label="Navigasi kembali">
            <a class="btn-secondary" href="{{ route('home') }}#now-showing">← Kembali ke katalog</a>
        </nav>

        <header class="reviews-page-hero panel">
            <div class="reviews-page-cover poster-art" data-category="{{ $content['category']['slug'] ?? '' }}">
                <img id="reviews-cover-img" alt="" decoding="async" hidden>
                <span class="poster-fallback" id="reviews-cover-fallback" aria-hidden="true">{{ $content['title'] }}</span>
            </div>
            <div class="reviews-page-meta">
                <p class="eyebrow">{{ $content['category']['name'] ?? 'Konten' }}</p>
                <h1 id="reviews-page-title">{{ $content['title'] }}</h1>
                <p class="reviews-page-submeta">
                    <span>{{ $content['creator_name'] }}</span>
                    @if (!empty($content['release_year']))
                        <span>{{ $content['release_year'] }}</span>
                    @endif
                    @if (!empty($content['genre']))
                        <span>{{ $content['genre'] }}</span>
                    @endif
                </p>
                @if (!empty($content['synopsis']))
                    <p class="reviews-page-synopsis">{{ $content['synopsis'] }}</p>
                @endif
            </div>
            <div class="reviews-summary-card" aria-live="polite">
                <p class="reviews-summary-label">Rating Ulasan</p>
                <p class="reviews-summary-score" id="reviews-avg-score">—</p>
                <div class="review-stars-display" id="reviews-avg-stars"></div>
                <p class="result-count" id="reviews-total-label">Memuat ulasan…</p>
                <div class="reviews-breakdown" id="reviews-breakdown" aria-label="Distribusi rating"></div>
            </div>
        </header>

        <section class="reviews-page-body" aria-labelledby="all-reviews-heading">
            <div class="detail-collection-guest" id="page-review-guest">
                <p>Masuk dengan akun pengguna untuk menulis ulasan pada judul ini.</p>
                <a class="btn-secondary" href="{{ route('login', ['notice' => 'review-required']) }}">Masuk untuk mengulas <span aria-hidden="true">↗</span></a>
            </div>
            <div class="detail-collection-guest" id="page-review-creator-note" hidden>
                <p>Akun kreator dapat melihat dan membalas ulasan pengguna melalui Creator Studio.</p>
                <a class="btn-secondary" href="{{ route('creator-studio') }}#studio-reviews">Buka Creator Studio <span aria-hidden="true">↗</span></a>
            </div>

            <form class="review-composer" id="page-review-form" hidden novalidate>
                <p class="review-composer-title" id="page-review-form-title">Tulis ulasan Anda</p>
                <div class="field">
                    <span class="field-label" id="page-review-rating-label">Penilaian</span>
                    <div class="star-picker-row">
                        <div class="star-picker" id="page-review-stars" role="radiogroup" aria-labelledby="page-review-rating-label">
                            @for ($star = 1; $star <= 5; $star++)
                                <button type="button" class="star-btn" role="radio" data-star="{{ $star }}" aria-checked="{{ $star === 5 ? 'true' : 'false' }}" aria-label="{{ $star }} dari 5 bintang">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
                                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                                    </svg>
                                </button>
                            @endfor
                        </div>
                        <span class="star-picker-caption" id="page-review-rating-caption">5 / 5 · Sangat bagus</span>
                    </div>
                    <input type="hidden" id="page-review-rating" name="rating" value="5">
                </div>
                <div class="field">
                    <label for="page-review-comment">Ulasan</label>
                    <textarea id="page-review-comment" name="comment" rows="3" minlength="10" maxlength="500" required aria-describedby="page-review-hint" placeholder="Bagikan pendapat Anda mengenai cerita, visual, atau alur judul ini (minimal 10 karakter)…"></textarea>
                    <span id="page-review-hint" class="field-hint">0 / 500 karakter · minimal 10 karakter</span>
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn-primary" id="page-review-submit">Kirim ulasan</button>
                    <button type="button" class="btn-secondary" id="page-review-cancel" hidden>Batal</button>
                </div>
            </form>

            <p id="page-review-feedback" class="feedback" role="status" hidden></p>

            <div class="collections-toolbar reviews-toolbar">
                <div class="reviews-toolbar-left">
                    <h2 id="all-reviews-heading" class="sr-only">Semua ulasan</h2>
                    <div class="filter-pills" id="reviews-rating-filters" role="group" aria-label="Filter rating ulasan">
                        <button type="button" class="filter-btn active" data-rating-filter="" aria-pressed="true">Semua</button>
                        <button type="button" class="filter-btn" data-rating-filter="5" aria-pressed="false">★ 5</button>
                        <button type="button" class="filter-btn" data-rating-filter="4" aria-pressed="false">★ 4</button>
                        <button type="button" class="filter-btn" data-rating-filter="3" aria-pressed="false">★ 3</button>
                        <button type="button" class="filter-btn" data-rating-filter="2" aria-pressed="false">★ 2</button>
                        <button type="button" class="filter-btn" data-rating-filter="1" aria-pressed="false">★ 1</button>
                        <button type="button" class="filter-btn" data-rating-filter="replied" aria-pressed="false">Dibalas kreator</button>
                    </div>
                </div>
                <label class="sort-box">
                    <span>Urutkan</span>
                    <select id="reviews-sort">
                        <option value="latest">Terbaru</option>
                        <option value="highest">Rating tertinggi</option>
                        <option value="lowest">Rating terendah</option>
                    </select>
                </label>
            </div>

            <p id="page-reviews-empty" class="feedback" role="status" hidden></p>
            <ul class="review-list reviews-page-list" id="page-reviews-list"></ul>
        </section>
    </section>

    <template id="page-review-item-template">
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
    <script type="module" src="{{ asset('js/flipplay-reviews.js') }}"></script>
@endsection
