<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('accommodation_listings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('accommodation_block_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 180);
            $table->string('slug', 200);
            $table->text('description')->nullable();
            $table->string('location')->nullable();
            $table->string('cover_image', 2048)->nullable();
            $table->string('category', 80)->nullable();
            $table->decimal('monthly_rent', 12, 2)->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('status', 24)->default('draft')->index();
            $table->timestamps();
            $table->unique(['tenant_id', 'slug']);
            $table->index(['tenant_id', 'status', 'title']);
        });

        Schema::create('listing_images', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('listing_id')->constrained('accommodation_listings')->cascadeOnDelete();
            $table->string('image_path', 2048);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('listing_amenities', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('listing_id')->constrained('accommodation_listings')->cascadeOnDelete();
            $table->string('name', 120);
            $table->timestamps();
            $table->unique(['listing_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('listing_amenities');
        Schema::dropIfExists('listing_images');
        Schema::dropIfExists('accommodation_listings');
    }
};
