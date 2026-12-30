<?php

use App\Http\Controllers\ContentWebController;
use Illuminate\Support\Facades\Route;

// Halaman Beranda Utama FlipPlay (Tampilan Bioskop / Cinema)
Route::get('/', [ContentWebController::class, 'home'])->name('home');
Route::view('/login', 'auth')->name('login');
Route::view('/register', 'auth', ['registering' => true])->name('register');
Route::view('/creator-studio', 'creator-studio')->name('creator-studio');

// Halaman Demo Modul 5 (akses manual via /contents atau /demo)
Route::get('/contents', [ContentWebController::class, 'index'])->name('contents.index');
Route::get('/demo', [ContentWebController::class, 'index'])->name('demo.index');
