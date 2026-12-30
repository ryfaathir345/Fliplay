@extends('flipplay-layout')

@php($registering = $registering ?? false)
@section('title', $registering ? 'Daftar' : 'Masuk')

@section('content')
    <section class="container account-page" aria-labelledby="auth-title">
        <div class="auth-panel">
            <h1 id="auth-title">{{ $registering ? 'Buat akun' : 'Masuk ke FlipPlay' }}</h1>
            <p id="auth-notice" class="feedback" role="status" hidden></p>
            <form id="auth-form" data-action="{{ $registering ? 'register' : 'login' }}" novalidate>
                @if ($registering)
                    <div class="field">
                        <label for="auth-name">Nama</label>
                        <input id="auth-name" name="name" autocomplete="name" required aria-describedby="auth-name-error">
                        <span id="auth-name-error" class="field-error" data-error-for="name" hidden></span>
                    </div>
                @endif
                <div class="field">
                    <label for="auth-email">Email</label>
                    <input id="auth-email" name="email" type="email" autocomplete="email" required aria-describedby="auth-email-error">
                    <span id="auth-email-error" class="field-error" data-error-for="email" hidden></span>
                </div>
                <div class="field">
                    <label for="auth-password">Kata sandi</label>
                    <div class="password-input">
                        <input id="auth-password" name="password" type="password" autocomplete="{{ $registering ? 'new-password' : 'current-password' }}" required aria-describedby="auth-password-error">
                        <button class="text-button" type="button" id="password-toggle" aria-controls="auth-password">Tampilkan</button>
                    </div>
                    <span id="auth-password-error" class="field-error" data-error-for="password" hidden></span>
                </div>
                <p id="auth-feedback" class="feedback" role="status" hidden></p>
                <button class="btn-primary" type="submit">{{ $registering ? 'Daftar' : 'Masuk' }} <span aria-hidden="true">↗</span></button>
            </form>
            <p class="auth-switch">
                @if ($registering)
                    Sudah punya akun? <a href="{{ route('login') }}">Masuk</a>
                @else
                    Belum punya akun? <a href="{{ route('register') }}">Daftar</a>
                @endif
            </p>
        </div>
        <img class="account-image" src="{{ asset('images/flipplay-cinema.webp') }}" alt="" width="1536" height="1024">
    </section>
@endsection

@section('script')
    <script type="module" src="{{ asset('js/flipplay-auth.js') }}"></script>
@endsection
