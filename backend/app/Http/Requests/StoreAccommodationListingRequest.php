<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreAccommodationListingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin', 'manager') ?? false;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:10000'],
            'location' => ['nullable', 'string', 'max:255'],
            'cover_image' => ['nullable', 'string', 'max:2048'],
            'gallery' => ['nullable', 'array', 'max:20'],
            'gallery.*' => ['required', 'string', 'max:2048'],
            'amenities' => ['nullable', 'array', 'max:40'],
            'amenities.*' => ['required', 'string', 'max:120'],
            'accommodation_block_id' => ['nullable', 'integer', 'exists:accommodation_blocks,id'],
            'category' => ['nullable', 'string', 'max:80'],
            'monthly_rent' => ['nullable', 'numeric', 'min:0'],
            'rent_min' => ['nullable', 'numeric', 'min:0'],
            'rent_max' => ['nullable', 'numeric', 'gte:rent_min'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'contact_name' => ['nullable', 'string', 'max:160'],
            'contact_phone' => ['nullable', 'string', 'max:32'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'google_maps_url' => ['nullable', 'string', 'max:2048'],
            'distance' => ['nullable', 'string', 'max:40'],
            'travel_time' => ['nullable', 'string', 'max:80'],
            'status' => ['sometimes', 'in:draft,published'],
        ];
    }
}
