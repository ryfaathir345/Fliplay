<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CollectionController;
use App\Http\Controllers\ContentController;
use App\Http\Controllers\CreatorStudioContentController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Auth Routes (Public & Protected)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);

    Route::middleware('auth:api')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });
});

/*
|--------------------------------------------------------------------------
| Public Catalog Routes (Dapat diakses tanpa login)
|--------------------------------------------------------------------------
*/
Route::apiResource('categories', CategoryController::class)->only(['index', 'show']);
Route::apiResource('contents', ContentController::class)->only(['index', 'show']);

/*
|--------------------------------------------------------------------------
| Protected Routes (Wajib login menggunakan Bearer Token JWT)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {
    // Semua pengguna login (user dan creator) dapat mengelola koleksi pribadi
    Route::apiResource('collections', CollectionController::class)->only(['index', 'store', 'update', 'destroy']);

    // Creator Studio: HANYA dapat diakses oleh role 'creator'
    Route::prefix('creator-studio')->name('creator-studio.')->middleware('role:creator')->group(function () {
        Route::apiResource('contents', CreatorStudioContentController::class);
    });
});
