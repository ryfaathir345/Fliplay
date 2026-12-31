<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CollectionController;
use App\Http\Controllers\ContentController;
use App\Http\Controllers\CreatorStudioContentController;
use App\Http\Controllers\CreatorStudioReviewController;
use App\Http\Controllers\ReviewController;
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
Route::get('contents/{content}/reviews', [ReviewController::class, 'index'])->name('contents.reviews.index');

/*
|--------------------------------------------------------------------------
| Protected Routes (Wajib login menggunakan Bearer Token JWT)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {
    // Koleksi pribadi & ulasan: HANYA dapat dikelola oleh pengguna login dengan role 'user' (creator tidak diperbolehkan)
    Route::middleware('role:user')->group(function () {
        Route::apiResource('collections', CollectionController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::post('contents/{content}/reviews', [ReviewController::class, 'store'])->name('contents.reviews.store');
        Route::patch('reviews/{review}', [ReviewController::class, 'update'])->name('reviews.update');
        Route::delete('reviews/{review}', [ReviewController::class, 'destroy'])->name('reviews.destroy');
    });

    // Creator Studio: HANYA dapat diakses oleh role 'creator'
    Route::prefix('creator-studio')->name('creator-studio.')->middleware('role:creator')->group(function () {
        Route::apiResource('contents', CreatorStudioContentController::class);
        Route::get('reviews', [CreatorStudioReviewController::class, 'index'])->name('reviews.index');
        Route::patch('reviews/{review}/reply', [CreatorStudioReviewController::class, 'reply'])->name('reviews.reply');
    });
});
