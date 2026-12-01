<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\InvitationController;
use App\Http\Controllers\Api\V1\ResourceController;
use App\Http\Controllers\Api\V1\AccommodationListingController;
use App\Http\Controllers\Api\V1\PublicListingController;
use App\Http\Controllers\Api\V1\VacancyReportController;
use App\Http\Controllers\Api\V1\ListingImageController;
use Illuminate\Support\Facades\Route;

Route::middleware(['tenant.public', 'throttle:60,1'])->prefix('public')->group(function (): void {
    Route::get('/listings', [PublicListingController::class, 'index']);
    Route::get('/listings/{listing}/vacancies', [PublicListingController::class, 'show'])->whereNumber('listing');
    Route::get('/listings/{listing}/cover', [ListingImageController::class, 'cover'])->whereNumber('listing');
    Route::get('/listings/{listing}/images/{image}', [ListingImageController::class, 'image'])->whereNumber('listing')->whereNumber('image');
    Route::get('/listings/{listing}', [PublicListingController::class, 'show'])->whereNumber('listing');
});

Route::middleware(['auth:sanctum', 'tenant.context', 'role:admin,manager'])->prefix('admin')->group(function (): void {
    Route::get('/listings', [AccommodationListingController::class, 'index']);
    Route::post('/listings', [AccommodationListingController::class, 'store']);
    Route::post('/listings/{listing}/images', [ListingImageController::class, 'upload'])->whereNumber('listing');
    Route::delete('/listings/{listing}/images/{image}', [ListingImageController::class, 'destroy'])->whereNumber('listing')->whereNumber('image');
    Route::get('/vacancy-report', VacancyReportController::class);
    Route::put('/listings/{listing}', [AccommodationListingController::class, 'update'])->whereNumber('listing');
    Route::delete('/listings/{listing}', [AccommodationListingController::class, 'destroy'])->whereNumber('listing');
    Route::patch('/listings/{listing}/publish', [AccommodationListingController::class, 'publish'])->whereNumber('listing');
    Route::patch('/listings/{listing}/unpublish', [AccommodationListingController::class, 'unpublish'])->whereNumber('listing');
});

Route::prefix('v1')->name('api.v1.')->group(function (): void {
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/auth/challenges', [AuthController::class, 'requestChallenge'])->middleware('throttle:5,1');
    Route::post('/auth/otp/verify', [AuthController::class, 'verifyOtp'])->middleware('throttle:10,1');
    Route::get('/auth/magic/consume', [AuthController::class, 'consumeMagicLink'])->name('auth.magic.consume')->middleware('throttle:10,1');
    Route::get('/invitations/{token}', [InvitationController::class, 'preview'])->middleware('throttle:20,1');
    Route::post('/invitations/accept', [InvitationController::class, 'accept'])->middleware('throttle:10,1');
    Route::post('/auth/password-reset', [\App\Http\Controllers\Api\V1\UserController::class, 'completeReset'])->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::middleware('tenant.context')->group(function (): void {
            Route::post('/invitations', [InvitationController::class, 'store']);
            Route::get('/notifications', [\App\Http\Controllers\Api\V1\NotificationController::class, 'index']);
            Route::patch('/notifications/{notification}/read', [\App\Http\Controllers\Api\V1\NotificationController::class, 'markRead']);
            Route::get('/residents/{resident}/documents', [\App\Http\Controllers\Api\V1\ResidentDocumentController::class, 'index']);
            Route::post('/residents/{resident}/documents', [\App\Http\Controllers\Api\V1\ResidentDocumentController::class, 'store']);
            Route::get('/resident-documents/{document}', [\App\Http\Controllers\Api\V1\ResidentDocumentController::class, 'download']);
            Route::delete('/resident-documents/{document}', [\App\Http\Controllers\Api\V1\ResidentDocumentController::class, 'destroy']);
            Route::get('/dashboard', [\App\Http\Controllers\Api\V1\DashboardController::class, 'show']);
            Route::get('/reports/{report}', [\App\Http\Controllers\Api\V1\ReportController::class, 'show']);
            Route::post('/visitors/{visitor}/check-in', [\App\Http\Controllers\Api\V1\WorkflowController::class, 'checkIn']);
            Route::post('/visitors/{visitor}/check-out', [\App\Http\Controllers\Api\V1\WorkflowController::class, 'checkOut']);
            Route::get('/visitors/{visitor}/logs', [\App\Http\Controllers\Api\V1\WorkflowController::class, 'visitorLogs']);
            Route::post('/allocations/{allocation}/vacate', [\App\Http\Controllers\Api\V1\WorkflowController::class, 'vacate']);
            Route::post('/allocations/{allocation}/transfer', [\App\Http\Controllers\Api\V1\WorkflowController::class, 'transfer']);
            Route::post('/maintenance-requests/{maintenanceRequest}/updates', [\App\Http\Controllers\Api\V1\WorkflowController::class, 'maintenanceUpdate']);
            Route::get('/maintenance-requests/{maintenanceRequest}/updates', [\App\Http\Controllers\Api\V1\WorkflowController::class, 'maintenanceUpdates']);
            Route::post('/incidents/{incident}/updates', [\App\Http\Controllers\Api\V1\WorkflowController::class, 'incidentUpdate']);
            Route::get('/incidents/{incident}/updates', [\App\Http\Controllers\Api\V1\WorkflowController::class, 'incidentUpdates']);
            Route::apiResource('users', \App\Http\Controllers\Api\V1\UserController::class)->only(['index', 'show', 'update']);
            Route::post('/users', [\App\Http\Controllers\Api\V1\UserController::class, 'store']);
            Route::delete('/users/{user}', [\App\Http\Controllers\Api\V1\UserController::class, 'destroy']);
            Route::post('/users/{user}/reset-credentials', [\App\Http\Controllers\Api\V1\UserController::class, 'resetCredentials']);
            $resources = 'blocks|rooms|beds|residents|visitors|maintenance-requests|incidents|invoices|payments|allocations|emergency-contacts';
            Route::get('/{resource}', [ResourceController::class, 'index'])->whereIn('resource', explode('|', $resources));
            Route::post('/{resource}', [ResourceController::class, 'store'])->whereIn('resource', explode('|', $resources));
            Route::get('/{resource}/{id}', [ResourceController::class, 'show'])->whereIn('resource', explode('|', $resources))->whereNumber('id');
            Route::match(['put', 'patch'], '/{resource}/{id}', [ResourceController::class, 'update'])->whereIn('resource', explode('|', $resources))->whereNumber('id');
            Route::delete('/{resource}/{id}', [ResourceController::class, 'destroy'])->whereIn('resource', explode('|', $resources))->whereNumber('id');
        });
    });
});
