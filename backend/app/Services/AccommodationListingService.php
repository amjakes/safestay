<?php

namespace App\Services;

use App\Models\AccommodationListing;
use App\Models\Bed;
use App\Models\Room;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

final class AccommodationListingService
{
    public function present(AccommodationListing $listing, bool $includeRooms = false): array
    {
        $listing->loadMissing(['images', 'amenities', 'owner', 'block.rooms.beds.allocations']);
        $rooms = $listing->block?->rooms ?? collect();
        $roomRows = $rooms->map(fn (Room $room): array => $this->presentRoom($room));
        $totalRooms = $rooms->count();
        $totalBeds = $roomRows->sum('capacity');
        $occupiedBeds = $roomRows->sum('occupied');
        if ($totalBeds === 0 && $listing->room_count !== null) {
            // Landlord listings have no bed inventory: the landlord states rooms and free rooms.
            $totalRooms = $listing->room_count;
            $totalBeds = $listing->room_count;
            $occupiedBeds = max(0, $listing->room_count - (int) $listing->rooms_available);
        }
        $vacancies = max(0, $totalBeds - $occupiedBeds);

        $result = [
            'id' => $listing->id,
            'tenant_id' => $listing->tenant_id,
            'accommodation_block_id' => $listing->accommodation_block_id,
            'title' => $listing->title,
            'name' => $listing->title,
            'slug' => $listing->slug,
            'description' => $listing->description,
            'location' => $listing->location,
            'cover_image' => $listing->cover_image,
            'cover_image_url' => $this->coverUrl($listing),
            'category' => $listing->category,
            'monthly_rent' => $listing->monthly_rent,
            'rent_min' => $listing->rent_min,
            'rent_max' => $listing->rent_max,
            'latitude' => $listing->latitude,
            'longitude' => $listing->longitude,
            'contact_name' => $listing->contact_name,
            'contact_phone' => $listing->contact_phone,
            'contact_email' => $listing->contact_email,
            'google_maps_url' => $listing->google_maps_url,
            'distance' => $listing->distance,
            'travel_time' => $listing->travel_time,
            'status' => $listing->status,
            'verified' => $listing->status === 'published' && $listing->verified_at !== null,
            'verified_at' => $listing->verified_at,
            'review_note' => $listing->review_note,
            'owner_id' => $listing->owner_id,
            'listed_by' => $listing->owner ? $listing->owner->name : 'Daystar Residence',
            'room_count' => $listing->room_count,
            'rooms_available' => $listing->rooms_available,
            'gallery' => $listing->images->pluck('image_path')->values(),
            'gallery_urls' => $listing->images->map(fn ($image): string => $this->imageUrl($listing, (string) $image->image_path, (int) $image->id))->values(),
            'images' => $listing->images->map(fn ($image): array => [
                'id' => $image->id,
                'image_path' => $image->image_path,
                'url' => $this->imageUrl($listing, (string) $image->image_path, (int) $image->id),
            ])->values(),
            'amenities' => $listing->amenities->pluck('name')->values(),
            'block' => $listing->block ? ['id' => $listing->block->id, 'name' => $listing->block->name, 'code' => $listing->block->code] : null,
            'total_rooms' => $totalRooms,
            'total_beds' => $totalBeds,
            'occupied_beds' => $occupiedBeds,
            'available_beds' => $vacancies,
            'vacancies' => $vacancies,
            'occupancy_rate' => $totalBeds > 0 ? round(($occupiedBeds / $totalBeds) * 100, 1) : 0,
            'occupancy_status' => $totalBeds === 0 ? 'unconfigured' : ($vacancies === 0 ? 'fully_occupied' : 'available'),
            'created_at' => $listing->created_at,
            'updated_at' => $listing->updated_at,
        ];

        if ($includeRooms) {
            $result['rooms'] = $roomRows->values();
        }

        return $result;
    }

    public function presentRoom(Room $room): array
    {
        $beds = $room->beds;
        $occupied = $beds->filter(fn (Bed $bed): bool => $this->isOccupied($bed));
        $capacity = $beds->count();
        $vacancies = $capacity - $occupied->count();

        return [
            'id' => $room->id,
            'number' => $room->number,
            'room_type' => $room->room_type,
            'capacity' => $capacity,
            'occupied' => $occupied->count(),
            'vacancies' => $vacancies,
            'status' => $capacity === 0 ? 'unconfigured' : ($vacancies > 0 ? 'available' : 'fully_occupied'),
            'beds' => $beds->map(fn (Bed $bed): array => [
                'id' => $bed->id,
                'label' => $bed->label,
                'status' => $this->isOccupied($bed) ? 'occupied' : ($bed->status === 'maintenance' ? 'maintenance' : 'available'),
                'monthly_rate' => $bed->monthly_rate,
            ])->values(),
        ];
    }

    public function vacancyMetrics(Collection $listings): array
    {
        $presented = $listings->map(fn (AccommodationListing $listing): array => $this->present($listing));
        $totalBeds = $presented->sum('total_beds');
        $occupied = $presented->sum('occupied_beds');
        $available = max(0, $totalBeds - $occupied);

        return [
            'total_listings' => $presented->count(),
            'total_rooms' => $presented->sum('total_rooms'),
            'total_beds' => $totalBeds,
            'occupied_spaces' => $occupied,
            'available_spaces' => $available,
            'occupancy_rate' => $totalBeds > 0 ? round(($occupied / $totalBeds) * 100, 1) : 0,
            'available_properties' => $presented->where('available_beds', '>', 0)->count(),
            'fully_occupied_properties' => $presented->where('total_beds', '>', 0)->where('available_beds', 0)->count(),
        ];
    }

    private function isOccupied(Bed $bed): bool
    {
        return $bed->allocations->contains(fn ($allocation): bool => $allocation->status === 'active');
    }

    private function coverUrl(AccommodationListing $listing): ?string
    {
        $path = $listing->cover_image;
        if (!$path) return null;
        if (Str::startsWith($path, ['http://', 'https://', 'data:'])) return $path;
        if (Str::startsWith($path, 'listings/')) return url('/api/public/listings/'.$listing->id.'/cover');
        return url('/'.ltrim($path, '/'));
    }

    private function imageUrl(AccommodationListing $listing, string $path, int $imageId): string
    {
        if (Str::startsWith($path, ['http://', 'https://', 'data:'])) return $path;
        if (Str::startsWith($path, 'listings/')) return url('/api/public/listings/'.$listing->id.'/images/'.$imageId);
        return url('/'.ltrim($path, '/'));
    }
}
