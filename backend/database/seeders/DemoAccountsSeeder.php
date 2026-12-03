<?php

namespace Database\Seeders;

use App\Models\AccommodationListing;
use App\Models\Role;
use App\Models\Tenant;
use App\Models\User;
use App\Models\ViewingRequest;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/** One student and one landlord so every dashboard in the proposal can be tried. */
final class DemoAccountsSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::query()->where('slug', config('safestay.tenant_slug', 'daystar-residence'))->firstOrFail();
        $password = Hash::make(env('DEMO_ACCOUNT_PASSWORD', 'SafeStayDemo!2026'));

        app(TenantContext::class)->run($tenant, function () use ($tenant, $password): void {
            $student = User::updateOrCreate(
                ['tenant_id' => $tenant->id, 'email' => 'student@daystar.test'],
                ['role_id' => Role::where('slug', 'student')->value('id'), 'name' => 'Demo Student', 'phone' => '+254700000010', 'password' => $password, 'status' => 'active', 'email_verified_at' => now()]
            );
            $landlord = User::updateOrCreate(
                ['tenant_id' => $tenant->id, 'email' => 'landlord@daystar.test'],
                ['role_id' => Role::where('slug', 'landlord')->value('id'), 'name' => 'Demo Landlord', 'phone' => '+254700000020', 'password' => $password, 'status' => 'active', 'email_verified_at' => now()]
            );

            $listing = AccommodationListing::firstOrCreate(['slug' => 'demo-landlord-bedsitters'], [
                'owner_id' => $landlord->id,
                'title' => 'Demo Landlord Bedsitters',
                'description' => 'Sample listing added from the landlord dashboard. It waits for an admin to review it before students can see it.',
                'location' => 'Kitengela Road, Athi River',
                'category' => 'Bedsitter',
                'monthly_rent' => 7000, 'rent_min' => 7000, 'rent_max' => 8500,
                'room_count' => 14, 'rooms_available' => 4,
                'distance' => '1.2 km', 'travel_time' => '15 mins walk',
                'latitude' => -1.4588, 'longitude' => 36.9601,
                'contact_name' => 'Demo Landlord', 'contact_phone' => '+254700000020',
                'status' => 'pending',
            ]);
            if ($listing->amenities()->doesntExist()) {
                foreach (['Wi-Fi', 'Water', 'Security', 'Study area'] as $amenity) $listing->amenities()->create(['name' => $amenity]);
            }

            $place = AccommodationListing::where('status', 'published')->orderBy('id')->first();
            if ($place) {
                \App\Models\SavedListing::firstOrCreate(['user_id' => $student->id, 'listing_id' => $place->id]);
                ViewingRequest::firstOrCreate(
                    ['student_id' => $student->id, 'listing_id' => $place->id],
                    ['preferred_date' => now()->addDays(3)->toDateString(), 'preferred_time' => 'afternoon', 'phone' => $student->phone, 'message' => 'I would like to see a single room.', 'status' => 'pending']
                );
            }
        });
    }
}
