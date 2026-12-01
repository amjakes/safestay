<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('subscriptions');

        if (Schema::hasColumn('tenants', 'plan_id')) {
            Schema::table('tenants', function (Blueprint $table): void {
                $table->dropForeign(['plan_id']);
                $table->dropColumn('plan_id');
            });
        }

        Schema::dropIfExists('subscription_plans');
    }

    public function down(): void
    {
        Schema::create('subscription_plans', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->unsignedInteger('max_users')->default(25);
            $table->unsignedInteger('max_beds')->default(250);
            $table->decimal('monthly_price', 12, 2)->default(0);
            $table->json('features')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('tenants', function (Blueprint $table): void {
            $table->foreignId('plan_id')->nullable()->constrained('subscription_plans')->nullOnDelete();
        });

        Schema::create('subscriptions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('plan_id')->constrained('subscription_plans')->restrictOnDelete();
            $table->string('status', 24)->default('active')->index();
            $table->date('starts_at');
            $table->date('ends_at')->nullable();
            $table->timestamps();
            $table->index(['tenant_id', 'status']);
        });
    }
};
