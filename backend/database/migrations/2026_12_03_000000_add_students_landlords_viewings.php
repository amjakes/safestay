<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Proposal features: student and landlord accounts, landlord listings that an
 * admin reviews before publication, saved listings, viewing requests and
 * enquiries from the About & Contact page.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('accommodation_listings', function (Blueprint $table): void {
            $table->foreignId('owner_id')->nullable()->after('accommodation_block_id')->constrained('users')->nullOnDelete();
            $table->unsignedInteger('room_count')->nullable()->after('travel_time');
            $table->unsignedInteger('rooms_available')->nullable()->after('room_count');
            $table->string('review_note', 500)->nullable()->after('status');
            $table->timestamp('verified_at')->nullable()->after('review_note');
        });

        Schema::create('saved_listings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('listing_id')->constrained('accommodation_listings')->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'listing_id']);
        });

        Schema::create('viewing_requests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('listing_id')->constrained('accommodation_listings')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->date('preferred_date');
            $table->string('preferred_time', 20);
            $table->string('phone', 32)->nullable();
            $table->string('message', 1000)->nullable();
            $table->string('status', 16)->default('pending')->index();
            $table->string('response_note', 500)->nullable();
            $table->timestamp('responded_at')->nullable();
            $table->timestamps();
            $table->index(['tenant_id', 'listing_id', 'status']);
        });

        Schema::create('enquiries', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('listing_id')->nullable()->constrained('accommodation_listings')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name', 120);
            $table->string('email');
            $table->string('phone', 32)->nullable();
            $table->string('subject', 160);
            $table->text('message');
            $table->string('status', 16)->default('new')->index();
            $table->text('reply')->nullable();
            $table->timestamp('replied_at')->nullable();
            $table->timestamps();
        });

        $now = now();
        foreach (['student' => 'Student', 'landlord' => 'Landlord'] as $slug => $name) {
            if (!DB::table('roles')->where('slug', $slug)->exists()) {
                DB::table('roles')->insert(['name' => $name, 'slug' => $slug, 'is_system' => true, 'created_at' => $now, 'updated_at' => $now]);
            }
        }
        // Everything already published was put there by residence staff.
        DB::table('accommodation_listings')->where('status', 'published')->update(['verified_at' => $now]);
    }

    public function down(): void
    {
        Schema::dropIfExists('enquiries');
        Schema::dropIfExists('viewing_requests');
        Schema::dropIfExists('saved_listings');
        Schema::table('accommodation_listings', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('owner_id');
            $table->dropColumn(['room_count', 'rooms_available', 'review_note', 'verified_at']);
        });
        DB::table('roles')->whereIn('slug', ['student', 'landlord'])->delete();
    }
};
