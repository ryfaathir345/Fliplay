<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\CatalogueController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->middleware('throttle:20,1')->group(function () {
    Route::post('register', [AccountController::class, 'register']);
    Route::post('login', [AccountController::class, 'login']);
});
Route::apiResource('media', CatalogueController::class)
    ->parameters(['media' => 'media'])
    ->only(['index', 'show']);
Route::middleware('auth:api')->group(function () {
    Route::get('auth/me', [AccountController::class, 'me']);
    Route::post('auth/logout', [AccountController::class, 'logout']);
    Route::middleware('creator')->group(function () {
        Route::apiResource('media', CatalogueController::class)
            ->parameters(['media' => 'media'])
            ->except(['index', 'show']);
        Route::prefix('creator')->name('creator.')->group(function () {
            Route::apiResource('media', CatalogueController::class)->parameters(['media' => 'media']);
        });
    });
});
