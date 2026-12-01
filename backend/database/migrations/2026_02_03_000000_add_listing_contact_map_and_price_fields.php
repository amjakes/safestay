<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('accommodation_listings', function (Blueprint $table): void {
            $table->decimal('rent_min', 12, 2)->nullable()->after('monthly_rent');
            $table->decimal('rent_max', 12, 2)->nullable()->after('rent_min');
            $table->string('contact_name', 160)->nullable()->after('longitude');
            $table->string('contact_phone', 32)->nullable()->after('contact_name');
            $table->string('contact_email')->nullable()->after('contact_phone');
            $table->string('google_maps_url', 2048)->nullable()->after('contact_email');
            $table->string('distance', 40)->nullable()->after('google_maps_url');
            $table->string('travel_time', 80)->nullable()->after('distance');
        });
    }

    public function down(): void
    {
        Schema::table('accommodation_listings', function (Blueprint $table): void {
            $table->dropColumn(['rent_min', 'rent_max', 'contact_name', 'contact_phone', 'contact_email', 'google_maps_url', 'distance', 'travel_time']);
        });
    }
};
