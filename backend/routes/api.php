<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\ClientPlanController;
use App\Http\Controllers\Api\HealthCheckController;
use App\Http\Middleware\EnsureActiveUser;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthCheckController::class);

Route::middleware('web')->group(function (): void {
    Route::get('/auth/csrf', [AuthController::class, 'csrf']);
    Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:auth-register');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:auth-login');

    Route::middleware(['auth:web', EnsureActiveUser::class])->group(function (): void {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::patch('/auth/theme', [AuthController::class, 'updateTheme']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/clients', [ClientController::class, 'index']);
        Route::get('/clients/{id}/plans', [ClientPlanController::class, 'index'])->whereUuid('id');
        Route::post('/clients/{id}/plans', [ClientPlanController::class, 'store'])->whereUuid('id');
        Route::put('/clients/{id}/plans/{planId}', [ClientPlanController::class, 'update'])->whereUuid('id')->whereUuid('planId');
        Route::post('/clients/import', [ClientController::class, 'import']);
        Route::put('/clients/{id}', [ClientController::class, 'save'])->whereUuid('id');
        Route::delete('/clients/{id}', [ClientController::class, 'destroy'])->whereUuid('id');
        Route::post('/clients/{id}/logo', [ClientController::class, 'uploadLogo'])->whereUuid('id');
        Route::delete('/clients/{id}/logo', [ClientController::class, 'deleteLogo'])->whereUuid('id');
        Route::get('/clients/{id}/logo', [ClientController::class, 'logo'])->whereUuid('id');
    });
});
