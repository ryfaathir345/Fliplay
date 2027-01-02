@extends('flipplay-layout')

@section('title', 'Koleksi Saya')

@section('content')
    <section class="container studio-page" aria-labelledby="collections-title">
        <p id="collections-access" class="feedback" role="status">Memeriksa akses…</p>
        <button type="button" class="btn-secondary" id="collections-retry" hidden>Coba lagi</button>

        <div id="collections-content" hidden>
            <header class="studio-heading">
                <div>
                    <h1 id="collections-title">Koleksi Saya</h1>
                    <p>Kelola daftar tontonan dan bacaan pribadi serta pantau progres Anda di FlipPlay.</p>
                </div>
                <div class="heading-actions">
                    <a class="btn-primary" href="{{ route('home') }}#now-showing">Jelajahi katalog <span aria-hidden="true">↗</span></a>
                </div>
            </header>

            <div class="collections-toolbar">
                <div class="filter-pills" id="collection-status-filters" role="group" aria-label="Filter status koleksi">
                    <button type="button" class="filter-btn active" data-status="" aria-pressed="true">Semua</button>
                    <button type="button" class="filter-btn" data-status="plan_to_consume" aria-pressed="false">Rencana</button>
                    <button type="button" class="filter-btn" data-status="watching" aria-pressed="false">Sedang ditonton</button>
                    <button type="button" class="filter-btn" data-status="reading" aria-pressed="false">Sedang dibaca</button>
                    <button type="button" class="filter-btn" data-status="completed" aria-pressed="false">Selesai</button>
                </div>
                <p id="collections-count" class="result-count" role="status"></p>
            </div>

            <p id="collections-feedback" class="feedback" role="status" hidden></p>
            <ul id="collections-list" class="collection-list"></ul>
        </div>
    </section>

    <template id="collection-item-template">
        <li class="collection-item">
            <div class="collection-cover">
                <span aria-hidden="true">▧</span>
                <img alt="" hidden>
            </div>
            <div class="collection-main">
                <div class="collection-meta-top">
                    <span class="collection-category" data-category></span>
                    <span class="poster-rating" data-rating></span>
                </div>
                <strong class="collection-title" data-title></strong>
                <p class="collection-creator" data-creator></p>
            </div>
            <form class="collection-controls" novalidate>
                <div class="field">
                    <label data-status-label>Status</label>
                    <select name="status">
                        <option value="plan_to_consume">Rencana</option>
                        <option value="reading">Sedang dibaca</option>
                        <option value="watching">Sedang ditonton</option>
                        <option value="completed">Selesai</option>
                    </select>
                </div>
                <div class="field collection-progress-field">
                    <label data-progress-label>Progres <span class="muted" data-total></span></label>
                    <input name="progress" type="number" min="0" value="0">
                </div>
                <div class="collection-actions">
                    <button type="submit" class="btn-secondary" data-save>Simpan</button>
                    <button type="button" class="btn-danger" data-remove>Hapus</button>
                </div>
                <p class="feedback collection-item-feedback" role="status" data-item-feedback hidden></p>
            </form>
        </li>
    </template>
@endsection

@section('script')
    <script type="module" src="{{ asset('js/flipplay-collections.js') }}"></script>
@endsection
