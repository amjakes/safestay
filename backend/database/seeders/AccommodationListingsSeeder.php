<?php

namespace Database\Seeders;

use App\Models\AccommodationBlock;
use App\Models\AccommodationListing;
use App\Models\Tenant;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Seeder;

final class AccommodationListingsSeeder extends Seeder
{
    private const PROPERTIES = [
        [
            'slug' => 'kryptons-apt', 'room_count' => 24, 'rooms_available' => 5, 'title' => 'Kryptons Apartments', 'category' => 'Bedsitter',
            'rent_min' => 6000, 'rent_max' => 8000, 'distance' => '570 m', 'travel_time' => '5–7 mins walk',
            'location' => 'H26V+P45, Athi River', 'latitude' => -1.4532, 'longitude' => 36.9654,
            'description' => 'Student-friendly bedsitter accommodation near Daystar University with private balconies, granite-top kitchenettes and ensuite bathrooms with hot water.',
            'amenities' => ['Private balcony', 'Granite-top kitchenette', 'Ensuite bathroom with hot water', 'Perimeter electric fence', 'High-capacity water storage'],
            'cover_image' => 'https://lh3.googleusercontent.com/grass-cs/AABkmLcXvtV7j5M6CFN66rxxmlKEo4LlEGQG7PU0_xMqMNf4pJIvxbcw503ErUKCi2_ir74-t1yJnjLnxEa8yecgZr3f54MtDPiz4opzbgtpQc-ejxn0s-tYRZrXe8jA-QP_9ocz05CQ=w408-h306-k-no',
        ],
        [
            'slug' => 'daystar-hostels-heri', 'room_count' => 60, 'rooms_available' => 12, 'title' => 'Daystar Hostels (Heri Homes Ltd)', 'category' => 'Single Rooms',
            'rent_min' => 5000, 'rent_max' => 7500, 'distance' => '575 m', 'travel_time' => '5–7 mins walk',
            'location' => 'H26V+2F8, Athi River', 'latitude' => -1.453, 'longitude' => 36.965,
            'description' => 'Student hostel accommodation offering single and double occupancy rooms, study facilities and controlled access close to Daystar University.',
            'amenities' => ['Single and double occupancy rooms', 'Study desks & wardrobes', 'High-speed Wi-Fi', 'Communal study lounges', 'Biometric security'],
            'cover_image' => 'https://herihomes.co.ke/project_images/1542626573_DSCN4396.jpg',
        ],
        [
            'slug' => 'orange-county', 'room_count' => 30, 'rooms_available' => 4, 'title' => 'Orange County (OC) Hostels', 'category' => 'Bedsitter',
            'rent_min' => 5500, 'rent_max' => 7500, 'distance' => '600 m', 'travel_time' => '6–8 mins walk',
            'location' => 'H26V+9F5, Athi River', 'latitude' => -1.4535, 'longitude' => 36.966,
            'description' => 'Self-contained hostel rooms near Daystar University, with convenient access and water backup.',
            'amenities' => ['Self-contained rooms', '24/7 access', 'Reliable water backup', 'Ground-floor convenience stores'],
            'cover_image' => 'https://lh3.googleusercontent.com/grass-cs/AABkmLdE8ZANiF59dHEdPAs1fNSjxpHpqPC2p_0N8lfVW6KNNkL8jyWNu-_bzuDEheT1uaW05tETCZDmO0o7dZsCEvT4RzQOmv0Ha4x66wjs0shQ9H8NFYvNW9a4PJVwCGHigzzpBthr9A=w510-h240-k-no',
        ],
        [
            'slug' => 'daystar-apts-kinanie', 'room_count' => 12, 'rooms_available' => 2, 'title' => 'Daystar Apartments (Kinanie Road)', 'category' => '1-Bedroom',
            'rent_min' => 10000, 'rent_max' => 14000, 'distance' => '690 m', 'travel_time' => '8–10 mins walk',
            'location' => 'H25V+4X3, Kinanie, Athi River', 'latitude' => -1.455, 'longitude' => 36.968,
            'description' => 'One-bedroom accommodation on Kinanie Road with a separate living area, fitted wardrobes and a balcony.',
            'amenities' => ['Separate living room', 'Fitted wardrobes', 'Balcony overlooking Lukenya Hills', 'Cabro parking', 'Borehole water'],
            'cover_image' => 'https://lh3.googleusercontent.com/grass-cs/AABkmLe-JgeFDv0wp3WONlD3jNoH_bmIgnOWMiCXKuBI_G67SKjrbYRs7qF381McKRKuZk1qVLTul5Ctu30HbMybMHWQCg2igHVapTAMAT1z_13ozz_zTwdSVj-1i1bNW8FnYzDQQj9D=w408-h725-k-no',
        ],
        [
            'slug' => 'keris-hostels', 'room_count' => 20, 'rooms_available' => 6, 'title' => 'Keris Hostels', 'category' => 'Single Rooms',
            'rent_min' => 4500, 'rent_max' => 6500, 'distance' => '750 m', 'travel_time' => '9–11 mins walk',
            'location' => 'H26V+VR2, Athi River', 'latitude' => -1.456, 'longitude' => 36.969,
            'description' => 'Affordable student hostel accommodation near Daystar University with a quiet study environment and secure gate access.',
            'amenities' => ['Affordable studio layout', 'Quiet study environment', 'Secure gate access', 'Consistent water availability'],
            'cover_image' => null,
        ],
        [
            'slug' => 'luminar-hostel', 'room_count' => 16, 'rooms_available' => 0, 'title' => 'Luminar Hostel', 'category' => 'Single Rooms',
            'rent_min' => 4500, 'rent_max' => 6500, 'distance' => '980 m', 'travel_time' => '12–15 mins walk',
            'location' => 'Lukenya campus zone', 'latitude' => -1.458, 'longitude' => 36.971,
            'description' => 'Compact private hostel accommodation near the Daystar University campus boundary with shared common spaces.',
            'amenities' => ['Compact private hostel', 'Shared common spaces', 'Near university boundary'],
            'cover_image' => 'https://lh3.googleusercontent.com/grass-cs/AABkmLfWfJSbdoQXEnQfAQLhVjSMeqx2W2W1OVaHXv1QLxSCsq3OXLNOF3F37Uc4awx4e6O2oJAvtDw6jz55fv1ReT-nxC4WTZs1aL2EQrnV_d_HD0Xh9l1yDoBERgtLwpvqg0rhZnwt=w408-h272-k-no',
        ],
        [
            'slug' => 'mti-hostels', 'room_count' => 40, 'rooms_available' => 9, 'title' => 'M.T.I Hostels Athi River', 'category' => 'Off-Campus Hostels',
            'rent_min' => 5000, 'rent_max' => 7000, 'distance' => '5.9 km', 'travel_time' => '10–12 mins drive',
            'location' => 'Athi River Township, HX3P+WF4', 'latitude' => -1.448, 'longitude' => 36.982,
            'description' => 'Student hostel facility in Athi River Township with access control and proximity to public transit.',
            'amenities' => ['Student hostel facility', '24/7 access control', 'Close to public transit'],
            'cover_image' => null,
        ],
        [
            'slug' => 'sunset-boulevard', 'room_count' => 18, 'rooms_available' => 3, 'title' => 'Sunset Boulevard Apartments', 'category' => '3-Bedroom',
            'rent_min' => 16000, 'rent_max' => 35000, 'distance' => '6.2 km', 'travel_time' => '10–12 mins drive',
            'location' => '39 Quarry Road, Athi River Town', 'latitude' => -1.445, 'longitude' => 36.985,
            'description' => 'Gated apartment estate in Athi River with one-, two- and three-bedroom configurations.',
            'amenities' => ['Gated estate', '1, 2 and 3 bedroom configurations', '24/7 security patrol', 'On-site commercial centre', 'Laundry yards and cabro driveways'],
            'cover_image' => 'https://www.sunsetboulevard.co.ke/img/figures/location/location1-BIG.jpg',
        ],
        [
            'slug' => 'vision-four', 'room_count' => 10, 'rooms_available' => 1, 'title' => 'Vision Four Apartments', 'category' => '2-Bedroom',
            'rent_min' => 22000, 'rent_max' => 28000, 'distance' => '6.7 km', 'travel_time' => '12–15 mins drive',
            'location' => 'Site Road, near To Glory Shop, Athi River', 'latitude' => -1.442, 'longitude' => 36.989,
            'description' => 'Two-bedroom apartment accommodation on Site Road, suitable for staff and long-term residents.',
            'amenities' => ['24-hour gated access', 'Spacious master ensuite', 'Ideal for staff and long-term tenants'],
            'cover_image' => 'https://lh3.googleusercontent.com/grass-cs/AABkmLc0KYyvtZ-TvXlOD71_qWF4431uAMX5ZG3d3zFrJkb-wPFumXr5tduwW-qu6oSnivpbnfX0VqiMQxXLJiObh66gPvv1zzxLsjNI3o2PPkY-c0OCJKtziEjSl9wWaFYkv19jqR6f=w408-h544-k-no',
        ],
    ];

    public function run(): void
    {
        $tenant = Tenant::query()->where('slug', config('safestay.tenant_slug', 'daystar-residence'))->firstOrFail();
        app(TenantContext::class)->run($tenant, function () use ($tenant): void {
            foreach (self::PROPERTIES as $index => $property) $this->seedProperty($tenant->id, $property, $index + 1);
        });
    }

    private function seedProperty(int $tenantId, array $property, int $sequence): void
    {
        $block = AccommodationBlock::query()->firstOrCreate(
            ['code' => 'PUB-'.str_pad((string) $sequence, 3, '0', STR_PAD_LEFT)],
            ['name' => $property['title'], 'address' => $property['location'], 'description' => 'Demo property inventory. Update exact units and availability from the admin panel.', 'is_active' => true]
        );

        $listing = AccommodationListing::query()->firstOrNew(['slug' => $property['slug']]);
        $isNew = !$listing->exists;
        if ($isNew) {
            $listing->fill([
                'accommodation_block_id' => $block->id,
                'title' => $property['title'],
                'description' => $property['description'],
                'location' => $property['location'],
                'cover_image' => $property['cover_image'],
                'category' => $property['category'],
                'monthly_rent' => $property['rent_min'],
                'rent_min' => $property['rent_min'],
                'rent_max' => $property['rent_max'],
                'latitude' => $property['latitude'],
                'longitude' => $property['longitude'],
                'google_maps_url' => 'https://www.google.com/maps/search/?api=1&query='.urlencode($property['latitude'].','.$property['longitude']),
                'distance' => $property['distance'],
                'travel_time' => $property['travel_time'],
                'status' => 'published',
                'verified_at' => now(),
                'room_count' => $property['room_count'],
                'rooms_available' => $property['rooms_available'],
            ]);
            $listing->save();
        } else {
            foreach (['accommodation_block_id' => $block->id, 'rent_min' => $property['rent_min'], 'rent_max' => $property['rent_max'], 'monthly_rent' => $property['rent_min'], 'latitude' => $property['latitude'], 'longitude' => $property['longitude']] as $key => $value) {
                if ($listing->{$key} === null) $listing->{$key} = $value;
            }
            if ($listing->room_count === null) {
                $listing->room_count = $property['room_count'];
                $listing->rooms_available = $property['rooms_available'];
            }
            if ($listing->status === 'published' && $listing->verified_at === null) $listing->verified_at = now();
            if (!$listing->google_maps_url) $listing->google_maps_url = 'https://www.google.com/maps/search/?api=1&query='.urlencode($property['latitude'].','.$property['longitude']);
            $listing->save();
        }

        if ($isNew) {
            foreach ($property['amenities'] as $amenity) $listing->amenities()->create(['name' => $amenity]);
            if ($property['cover_image']) $listing->images()->create(['image_path' => $property['cover_image'], 'sort_order' => 0]);
        }
    }
}
