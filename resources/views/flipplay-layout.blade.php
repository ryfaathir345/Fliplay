<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title') · FlipPlay</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <meta name="theme-color" content="#101010">
    <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="icon" type="image/png" href="{{ asset('images/flipplay-icon-orange.png') }}">
    <link rel="stylesheet" href="{{ asset('css/flipplay.css') }}">
</head>
<body
    @if (request()->routeIs('home')) class="front-page" @endif
    data-api-url="{{ config('flipplay.api_url') }}"
    data-home-url="{{ route('home', absolute: false) }}"
    data-login-url="{{ route('login', absolute: false) }}"
    data-collections-url="{{ route('collections', absolute: false) }}"
    data-studio-url="{{ route('creator-studio', absolute: false) }}"
>
    <a class="skip-link" href="#main-content">Lewati ke konten</a>
    <header class="navbar">
        <div class="container nav-inner">
            <a href="{{ route('home') }}" class="brand" aria-label="FlipPlay, beranda">
                <span class="brand-mark" aria-hidden="true"></span>
                <span class="brand-text">Flip<span>Play</span></span>
            </a>
            <div class="nav-mobile-actions">
                <button class="nav-toggle" id="nav-search-toggle" type="button" aria-controls="nav-search" aria-expanded="false" aria-label="Buka pencarian">
                    <span class="search-icon" aria-hidden="true"></span>
                </button>
                <button class="nav-toggle" id="nav-toggle" type="button" aria-controls="primary-menu" aria-expanded="false" aria-label="Buka menu">
                    <span class="nav-toggle-icon" aria-hidden="true"></span>
                </button>
            </div>
            <div class="nav-menu" id="primary-menu">
                <nav id="primary-navigation" aria-label="Navigasi utama">
                    <ul class="nav-links">
                        <li><a data-destination="home" href="{{ route('home') }}">Beranda</a></li>
                        <li><a data-destination="film" href="{{ route('home', ['category' => 'film']) }}#now-showing">Film</a></li>
                        <li><a data-destination="anime" href="{{ route('home', ['category' => 'anime']) }}#now-showing">Anime</a></li>
                        <li><a data-destination="rating" href="{{ route('home', ['sort' => 'rating']) }}#now-showing">Rating tertinggi</a></li>
                        <li><a data-destination="catalog" href="{{ route('home') }}#now-showing">Katalog</a></li>
                        <li data-collections-nav hidden><a data-destination="collections" href="{{ route('collections') }}" @if (request()->routeIs('collections')) aria-current="page" @endif>Koleksi Saya</a></li>
                    </ul>
                </nav>
                <div class="nav-actions">
                    <button class="nav-desktop-search" id="nav-desktop-search" type="button" aria-controls="nav-search" aria-expanded="false" aria-label="Buka pencarian">
                        <span class="search-icon" aria-hidden="true"></span>
                    </button>
                    <form class="nav-search" id="nav-search" action="{{ route('home') }}#now-showing" role="search">
                        <label class="sr-only" for="catalog-search">Cari katalog</label>
                        <input type="search" name="search" id="catalog-search" placeholder="Cari di FlipPlay" maxlength="120">
                        <button type="submit" aria-label="Cari"><span class="search-icon" aria-hidden="true"></span></button>
                    </form>
                    <div class="nav-account">
                        <a class="nav-cta" href="{{ route('login') }}" data-login-link>Masuk</a>
                        <button type="button" class="account-toggle" aria-controls="nav-account-panel" aria-expanded="false" aria-label="Menu akun" data-account-toggle hidden>
                            <span class="account-avatar" data-account-initials aria-hidden="true"></span>
                        </button>
                        <div class="account-panel" id="nav-account-panel">
                            <p class="account-name" data-account-name hidden></p>
                            <a href="{{ route('collections') }}" @if (request()->routeIs('collections')) aria-current="page" @endif data-collections-link hidden>Koleksi Saya</a>
                            <a href="{{ route('creator-studio') }}" @if (request()->routeIs('creator-studio')) aria-current="page" @endif data-studio-link hidden>Creator Studio</a>
                            <button type="button" data-logout hidden>Keluar</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div class="nav-scrim" aria-hidden="true"></div>
    </header>

    <main id="main-content">
        @yield('content')
    </main>

    <footer>
        <div class="container footer-inner">
            <a class="footer-brand" href="{{ route('home') }}">FlipPlay</a>
            <nav class="footer-links" aria-label="Jelajahi FlipPlay">
                <a href="{{ route('home') }}#now-showing">Katalog</a>
                <a href="{{ route('home', ['category' => 'film']) }}#now-showing">Film</a>
                <a href="{{ route('home', ['category' => 'anime']) }}#now-showing">Anime</a>
            </nav>
            <span>&copy; {{ date('Y') }} FlipPlay</span>
        </div>
    </footer>
    <script type="module" src="{{ asset('js/flipplay-navigation.js') }}"></script>
    @yield('script')
</body>
</html>
