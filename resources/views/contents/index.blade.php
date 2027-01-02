@extends('flipplay-layout')

@section('title', 'Daftar Katalog')

@section('content')
    <section class="container legacy-page" aria-labelledby="legacy-title">
        <div class="studio-heading">
            <h1 id="legacy-title">Daftar katalog</h1>
            <a class="btn-secondary" href="{{ route('home') }}#now-showing">Lihat poster</a>
        </div>
        <nav class="filter-pills" aria-label="Filter kategori">
            <a href="{{ route('contents.index') }}" class="filter-btn {{ empty($activeCategory) ? 'active' : '' }}">Semua</a>
            @foreach ($categories as $category)
                <a href="{{ route('contents.index', ['category' => $category->slug]) }}"
                   class="filter-btn {{ $activeCategory === $category->slug ? 'active' : '' }}">
                    {{ $category->name }}
                </a>
            @endforeach
        </nav>
        <div class="table-wrap" role="region" aria-label="Daftar judul" tabindex="0">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Judul &amp; Kreator</th>
                        <th>Kategori</th>
                        <th>Genre</th>
                        <th>Rating</th>
                        <th>Status</th>
                        <th>Thumbnail</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($contents as $item)
                        <tr>
                            <td>{{ $item['id'] }}</td>
                            <td class="title-cell">
                                <strong>{{ $item['title'] }}</strong>
                                <small>{{ $item['creator_name'] }} ({{ $item['release_year'] ?? '-' }})</small>
                            </td>
                            <td><span class="badge">{{ $item['category']['name'] ?? '-' }}</span></td>
                            <td>{{ $item['genre'] }}</td>
                            <td>{{ number_format((float) $item['rating'], 2) }}</td>
                            <td>
                                <span class="badge status-{{ $item['status'] }}">
                                    {{ ucfirst($item['status']) }}
                                </span>
                            </td>
                            <td>
                                @if (!empty($item['thumbnail_url']))
                                    <a href="{{ $item['thumbnail_url'] }}" target="_blank" class="btn-secondary" rel="noopener">Buka File</a>
                                @else
                                    <span class="muted">Tidak ada</span>
                                @endif
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="7" class="table-empty">
                                Belum ada konten yang dipublikasikan.
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </section>
@endsection

@section('script')
    <script type="module">
        import { refreshSession } from @json(asset('js/flipplay-client.js'));
        refreshSession().catch((error) => {
            if (error.status !== 401) {
                console.warn(error.message);
            }
        });
    </script>
@endsection
