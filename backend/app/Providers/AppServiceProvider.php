<?php

namespace App\Providers;

use App\Models\AccommodationBlock;
use App\Models\Bed;
use App\Models\Incident;
use App\Models\Invoice;
use App\Models\MaintenanceRequest;
use App\Models\Payment;
use App\Models\Resident;
use App\Models\Room;
use App\Models\RoomAllocation;
use App\Models\User;
use App\Models\Visitor;
use App\Policies\IncidentPolicy;
use App\Policies\InvoicePolicy;
use App\Policies\MaintenanceRequestPolicy;
use App\Policies\PaymentPolicy;
use App\Policies\ResidentPolicy;
use App\Policies\RoomAllocationPolicy;
use App\Policies\UserPolicy;
use App\Policies\VisitorPolicy;
use App\Policies\TenantAccessPolicy;
use App\Support\Tenancy\TenantContext;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(TenantContext::class);
        $this->app->bind(\App\Services\PaymentService::class, fn ($app) => new \App\Services\PaymentService([
            $app->make(\App\Services\Payments\MpesaPaymentStrategy::class),
            $app->make(\App\Services\Payments\CardPaymentStrategy::class),
            $app->make(\App\Services\Payments\CashPaymentStrategy::class),
            $app->make(\App\Services\Payments\BankTransferPaymentStrategy::class),
        ]));
    }

    public function boot(): void
    {
        $notifications = $this->app->make(\Illuminate\Notifications\ChannelManager::class);
        $notifications->extend('sms', fn () => $this->app->make(\App\Channels\SmsChannel::class));
        $notifications->extend('tenant_database', fn () => $this->app->make(\App\Channels\TenantDatabaseChannel::class));
        Event::listen(\App\Events\DomainActionRecorded::class, \App\Listeners\LogDomainAction::class);
        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)->by(
            $request->user()?->getAuthIdentifier() ?? $request->ip()
        ));

        // Each limiter keeps its own counter per route, so browsing listings
        // never uses up a visitor's login or sign-up attempts.
        RateLimiter::for('public', fn (Request $request) => Limit::perMinute(120)->by('public|'.$request->ip()));
        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(10)->by('auth|'.$request->path().'|'.$request->ip()));
        RateLimiter::for('forms', fn (Request $request) => Limit::perMinute(5)->by('forms|'.$request->path().'|'.$request->ip()));

        Gate::policy(User::class, UserPolicy::class);
        Gate::policy(AccommodationBlock::class, TenantAccessPolicy::class);
        Gate::policy(Room::class, TenantAccessPolicy::class);
        Gate::policy(Bed::class, TenantAccessPolicy::class);
        Gate::policy(Resident::class, ResidentPolicy::class);
        Gate::policy(\App\Models\EmergencyContact::class, \App\Policies\EmergencyContactPolicy::class);
        Gate::policy(\App\Models\ResidentDocument::class, \App\Policies\ResidentDocumentPolicy::class);
        Gate::policy(RoomAllocation::class, RoomAllocationPolicy::class);
        Gate::policy(Visitor::class, VisitorPolicy::class);
        Gate::policy(MaintenanceRequest::class, MaintenanceRequestPolicy::class);
        Gate::policy(Incident::class, IncidentPolicy::class);
        Gate::policy(Invoice::class, InvoicePolicy::class);
        Gate::policy(Payment::class, PaymentPolicy::class);
    }
}
