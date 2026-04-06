<?php

declare(strict_types=1);

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\GroupController;
use App\Http\Controllers\Api\GroupMemberController;
use App\Http\Controllers\Api\SettlementController;
use App\Http\Controllers\Api\SummaryController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — Rachar Conta
|--------------------------------------------------------------------------
*/

// Auth (público)
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
});

// Rotas protegidas por Sanctum
Route::middleware('auth:sanctum')->group(function () {
    // Auth
    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::put('me', [AuthController::class, 'updateProfile']);
        Route::post('logout', [AuthController::class, 'logout']);
    });

    // Grupos
    Route::get('groups', [GroupController::class, 'index']);
    Route::post('groups', [GroupController::class, 'store']);
    Route::post('groups/join', [GroupController::class, 'join']);
    Route::get('groups/{id}', [GroupController::class, 'show']);
    Route::put('groups/{id}', [GroupController::class, 'update']);
    Route::delete('groups/{id}', [GroupController::class, 'destroy']);
    Route::delete('groups/{id}/leave', [GroupController::class, 'leave']);

    // Membros
    Route::get('groups/{groupId}/members', [GroupMemberController::class, 'index']);
    Route::post('groups/{groupId}/members', [GroupMemberController::class, 'store']);
    Route::delete('groups/{groupId}/members/{memberId}', [GroupMemberController::class, 'destroy']);

    // Despesas
    Route::get('groups/{groupId}/expenses', [ExpenseController::class, 'index']);
    Route::post('groups/{groupId}/expenses', [ExpenseController::class, 'store']);
    Route::put('groups/{groupId}/expenses/{expenseId}', [ExpenseController::class, 'update']);
    Route::delete('groups/{groupId}/expenses/{expenseId}', [ExpenseController::class, 'destroy']);

    // Acertos
    Route::get('groups/{groupId}/settlements', [SettlementController::class, 'index']);
    Route::post('groups/{groupId}/settlements', [SettlementController::class, 'store']);

    // Resumo / saldos
    Route::get('groups/{groupId}/summary', SummaryController::class);
});
