<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AdController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\CampaignController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\UserController;

Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);

Route::get('/ads', [AdController::class, 'index']);

Route::middleware('jwt')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/ads', [AdController::class, 'store']);
    Route::get('/ads/mine', [AdController::class, 'mine']);
    Route::get('/users', [UserController::class, 'index']);
    Route::get('/admin/ads', [AdminController::class, 'index']);
    Route::patch('/ads/{ad}/approve', [AdminController::class, 'approve']);
    Route::patch('/ads/{ad}/reject', [AdminController::class, 'reject']);
    Route::get('/campaigns', [CampaignController::class, 'index']);
    Route::post('/campaigns', [CampaignController::class, 'store']);
    Route::post('/payments/momo', [PaymentController::class, 'momo']);
    Route::get('/payments/{payment}/status', [PaymentController::class, 'status']);
});
