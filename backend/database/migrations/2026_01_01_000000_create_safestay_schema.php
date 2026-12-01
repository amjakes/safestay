<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('tenants')) {
            Schema::create('tenants', function (Blueprint $table): void {
                $table->id();
                $table->string('name');
                $table->string('slug')->unique();
                $table->string('status', 24)->default('active')->index();
                $table->string('timezone', 64)->default('Africa/Nairobi');
                $table->string('currency', 3)->default('KES');
                $table->json('settings')->nullable();
                $table->timestamp('suspended_at')->nullable();
                $table->timestamps();

            });
        }

        if (!Schema::hasTable('roles')) {
            Schema::create('roles', function (Blueprint $table): void {
                $table->id();
                $table->string('name');
                $table->string('slug')->unique();
                $table->boolean('is_system')->default(true);
                $table->timestamps();

            });
        }

        if (!Schema::hasTable('permissions')) {
            Schema::create('permissions', function (Blueprint $table): void {
                $table->id();
                $table->string('name');
                $table->string('slug')->unique();
                $table->string('module', 64)->index();
                $table->timestamps();

            });
        }

        if (!Schema::hasTable('permission_role')) {
            Schema::create('permission_role', function (Blueprint $table): void {
                $table->foreignId('role_id')->constrained()->cascadeOnDelete();
                $table->foreignId('permission_id')->constrained()->cascadeOnDelete();
                $table->primary(['role_id', 'permission_id']);

            });
        }

        if (!Schema::hasTable('users')) {
            Schema::create('users', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->nullable()->constrained()->cascadeOnDelete();
                $table->foreignId('role_id')->constrained()->restrictOnDelete();
                $table->string('name');
                $table->string('email');
                $table->string('phone', 32)->nullable();
                $table->string('password');
                $table->string('status', 24)->default('active')->index();
                $table->timestamp('email_verified_at')->nullable();
                $table->timestamp('last_login_at')->nullable();
                $table->rememberToken();
                $table->timestamps();
                $table->unique(['tenant_id', 'email']);
                $table->index(['tenant_id', 'role_id', 'status']);

            });
        }

        if (!Schema::hasTable('tenant_invitations')) {
            Schema::create('tenant_invitations', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('role_id')->constrained()->restrictOnDelete();
                $table->foreignId('invited_by')->constrained('users')->cascadeOnDelete();
                $table->string('email');
                $table->string('name');
                $table->char('token_hash', 64)->unique();
                $table->timestamp('expires_at');
                $table->timestamp('accepted_at')->nullable();
                $table->timestamps();
                $table->unique(['tenant_id', 'email', 'accepted_at']);
                $table->index(['tenant_id', 'email', 'expires_at']);

            });
        }

        if (!Schema::hasTable('auth_challenges')) {
            Schema::create('auth_challenges', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->nullable()->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->string('email');
                $table->string('purpose', 24);
                $table->char('token_hash', 64);
                $table->unsignedTinyInteger('attempts')->default(0);
                $table->timestamp('expires_at')->index();
                $table->timestamp('consumed_at')->nullable();
                $table->timestamps();
                $table->index(['email', 'purpose', 'consumed_at']);

            });
        }

        if (!Schema::hasTable('personal_access_tokens')) {
            Schema::create('personal_access_tokens', function (Blueprint $table): void {
                $table->id();
                $table->morphs('tokenable');
                $table->string('name');
                $table->string('token', 64)->unique();
                $table->text('abilities')->nullable();
                $table->timestamp('last_used_at')->nullable();
                $table->timestamp('expires_at')->nullable()->index();
                $table->timestamps();

            });
        }

        if (!Schema::hasTable('accommodation_blocks')) {
            Schema::create('accommodation_blocks', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->string('name');
                $table->string('code', 32);
                $table->string('address')->nullable();
                $table->text('description')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
                $table->unique(['tenant_id', 'code']);

            });
        }

        if (!Schema::hasTable('rooms')) {
            Schema::create('rooms', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('accommodation_block_id')->constrained()->cascadeOnDelete();
                $table->string('number', 32);
                $table->string('room_type', 48)->default('standard');
                $table->unsignedTinyInteger('floor')->nullable();
                $table->text('notes')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
                $table->unique(['tenant_id', 'accommodation_block_id', 'number']);
                $table->index(['tenant_id', 'room_type', 'is_active']);

            });
        }

        if (!Schema::hasTable('beds')) {
            Schema::create('beds', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('room_id')->constrained()->cascadeOnDelete();
                $table->string('label', 32);
                $table->string('status', 24)->default('available')->index();
                $table->decimal('monthly_rate', 12, 2)->default(0);
                $table->timestamps();
                $table->unique(['tenant_id', 'room_id', 'label']);
                $table->index(['tenant_id', 'status']);

            });
        }

        if (!Schema::hasTable('residents')) {
            Schema::create('residents', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
                $table->string('resident_number', 48);
                $table->string('first_name');
                $table->string('last_name');
                $table->string('email')->nullable();
                $table->string('phone', 32)->nullable();
                $table->date('date_of_birth')->nullable();
                $table->string('gender', 32)->nullable();
                $table->string('status', 24)->default('active')->index();
                $table->date('joined_at')->nullable();
                $table->json('metadata')->nullable();
                $table->timestamps();
                $table->unique(['tenant_id', 'resident_number']);
                $table->index(['tenant_id', 'last_name', 'first_name']);

            });
        }

        if (!Schema::hasTable('emergency_contacts')) {
            Schema::create('emergency_contacts', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('resident_id')->constrained()->cascadeOnDelete();
                $table->string('name');
                $table->string('relationship', 48);
                $table->string('phone', 32);
                $table->string('email')->nullable();
                $table->boolean('is_primary')->default(false);
                $table->timestamps();
                $table->index(['tenant_id', 'resident_id']);

            });
        }

        if (!Schema::hasTable('resident_documents')) {
            Schema::create('resident_documents', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('resident_id')->constrained()->cascadeOnDelete();
                $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
                $table->string('document_type', 48);
                $table->string('original_name');
                $table->string('disk', 32)->default('local');
                $table->string('path');
                $table->string('mime_type', 128);
                $table->unsignedBigInteger('size_bytes');
                $table->timestamps();
                $table->index(['tenant_id', 'resident_id']);

            });
        }

        if (!Schema::hasTable('room_allocations')) {
            Schema::create('room_allocations', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('resident_id')->constrained()->restrictOnDelete();
                $table->foreignId('bed_id')->constrained()->restrictOnDelete();
                $table->foreignId('allocated_by')->constrained('users')->restrictOnDelete();
                $table->date('starts_at');
                $table->date('ends_at')->nullable();
                $table->timestamp('vacated_at')->nullable();
                $table->string('status', 24)->default('active')->index();
                $table->decimal('monthly_rate', 12, 2);
                $table->text('notes')->nullable();
                $table->timestamps();
                $table->index(['tenant_id', 'resident_id', 'status']);
                $table->index(['tenant_id', 'bed_id', 'status']);

            });
        }

        if (!Schema::hasTable('visitors')) {
            Schema::create('visitors', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('resident_id')->nullable()->constrained()->nullOnDelete();
                $table->foreignId('registered_by')->constrained('users')->restrictOnDelete();
                $table->string('name');
                $table->string('phone', 32)->nullable();
                $table->string('identification_type', 32)->nullable();
                $table->string('identification_reference')->nullable();
                $table->string('purpose');
                $table->string('status', 24)->default('registered')->index();
                $table->timestamps();
                $table->index(['tenant_id', 'created_at']);

            });
        }

        if (!Schema::hasTable('visitor_logs')) {
            Schema::create('visitor_logs', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('visitor_id')->constrained()->cascadeOnDelete();
                $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
                $table->string('event', 24);
                $table->timestamp('occurred_at');
                $table->text('notes')->nullable();
                $table->timestamps();
                $table->index(['tenant_id', 'visitor_id', 'occurred_at']);

            });
        }

        if (!Schema::hasTable('maintenance_requests')) {
            Schema::create('maintenance_requests', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('resident_id')->nullable()->constrained()->nullOnDelete();
                $table->foreignId('bed_id')->nullable()->constrained()->nullOnDelete();
                $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('reported_by')->constrained('users')->restrictOnDelete();
                $table->string('title');
                $table->text('description');
                $table->string('priority', 24)->default('medium')->index();
                $table->string('status', 24)->default('open')->index();
                $table->timestamp('closed_at')->nullable();
                $table->timestamps();
                $table->index(['tenant_id', 'status', 'priority']);

            });
        }

        if (!Schema::hasTable('maintenance_updates')) {
            Schema::create('maintenance_updates', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('maintenance_request_id')->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->restrictOnDelete();
                $table->string('from_status', 24)->nullable();
                $table->string('to_status', 24);
                $table->text('message')->nullable();
                $table->timestamps();
                $table->index(['tenant_id', 'maintenance_request_id']);

            });
        }

        if (!Schema::hasTable('incidents')) {
            Schema::create('incidents', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('resident_id')->nullable()->constrained()->nullOnDelete();
                $table->foreignId('reported_by')->constrained('users')->restrictOnDelete();
                $table->string('reference', 48);
                $table->string('title');
                $table->text('description');
                $table->string('category', 48)->default('general');
                $table->string('severity', 24)->default('medium')->index();
                $table->string('status', 24)->default('reported')->index();
                $table->text('security_notes')->nullable();
                $table->text('resolution')->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->timestamps();
                $table->unique(['tenant_id', 'reference']);
                $table->index(['tenant_id', 'status', 'severity']);

            });
        }

        if (!Schema::hasTable('incident_updates')) {
            Schema::create('incident_updates', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('incident_id')->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->restrictOnDelete();
                $table->string('from_status', 24)->nullable();
                $table->string('to_status', 24);
                $table->text('security_note')->nullable();
                $table->text('resolution_note')->nullable();
                $table->timestamps();
                $table->index(['tenant_id', 'incident_id']);

            });
        }

        if (!Schema::hasTable('invoices')) {
            Schema::create('invoices', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('resident_id')->constrained()->restrictOnDelete();
                $table->string('invoice_number', 48);
                $table->date('issued_at');
                $table->date('due_at');
                $table->decimal('subtotal', 12, 2);
                $table->decimal('tax', 12, 2)->default(0);
                $table->decimal('total', 12, 2);
                $table->decimal('balance', 12, 2);
                $table->string('currency', 3)->default('KES');
                $table->string('status', 24)->default('unpaid')->index();
                $table->json('line_items');
                $table->timestamps();
                $table->unique(['tenant_id', 'invoice_number']);
                $table->index(['tenant_id', 'resident_id', 'status']);

            });
        }

        if (!Schema::hasTable('payments')) {
            Schema::create('payments', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('resident_id')->constrained()->restrictOnDelete();
                $table->foreignId('invoice_id')->nullable()->constrained()->nullOnDelete();
                $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
                $table->string('reference', 64);
                $table->string('method', 24)->index();
                $table->string('provider_reference')->nullable();
                $table->decimal('amount', 12, 2);
                $table->string('currency', 3)->default('KES');
                $table->string('status', 24)->default('completed')->index();
                $table->timestamp('paid_at');
                $table->text('notes')->nullable();
                $table->timestamps();
                $table->unique(['tenant_id', 'reference']);
                $table->unique(['tenant_id', 'method', 'provider_reference']);
                $table->index(['tenant_id', 'resident_id', 'paid_at']);

            });
        }

        if (!Schema::hasTable('receipts')) {
            Schema::create('receipts', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->foreignId('payment_id')->constrained()->restrictOnDelete();
                $table->string('receipt_number', 48);
                $table->timestamp('issued_at');
                $table->json('snapshot');
                $table->timestamps();
                $table->unique(['tenant_id', 'receipt_number']);

            });
        }

        if (!Schema::hasTable('notifications')) {
            Schema::create('notifications', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
                $table->string('type');
                $table->morphs('notifiable');
                $table->text('data');
                $table->timestamp('read_at')->nullable();
                $table->timestamps();
                $table->index(['tenant_id', 'notifiable_type', 'notifiable_id', 'read_at'], 'notifications_tenant_notifiable_read_idx');

            });
        }

        if (!Schema::hasIndex('notifications', 'notifications_tenant_notifiable_read_idx')) {
            Schema::table('notifications', function (Blueprint $table): void {
                $table->index(
                    ['tenant_id', 'notifiable_type', 'notifiable_id', 'read_at'],
                    'notifications_tenant_notifiable_read_idx'
                );
            });
        }

        if (!Schema::hasTable('audit_logs')) {
            Schema::create('audit_logs', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->nullable()->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
                $table->string('event', 100)->index();
                $table->morphs('subject');
                $table->json('metadata')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->string('user_agent', 512)->nullable();
                $table->timestamp('created_at')->useCurrent();
                $table->index(['tenant_id', 'created_at']);

            });
        }

        if (!Schema::hasTable('activity_logs')) {
            Schema::create('activity_logs', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('tenant_id')->nullable()->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
                $table->string('description');
                $table->string('subject_type')->nullable();
                $table->unsignedBigInteger('subject_id')->nullable();
                $table->json('properties')->nullable();
                $table->timestamp('created_at')->useCurrent();
                $table->index(['tenant_id', 'created_at']);
                $table->index(['subject_type', 'subject_id']);

            });
        }

        if (!Schema::hasTable('password_reset_tokens')) {
            Schema::create('password_reset_tokens', function (Blueprint $table): void {
                $table->string('email')->primary();
                $table->string('token');
                $table->timestamp('created_at')->nullable();

            });
        }

        if (!Schema::hasTable('sessions')) {
            Schema::create('sessions', function (Blueprint $table): void {
                $table->string('id')->primary();
                $table->foreignId('user_id')->nullable()->index();
                $table->string('ip_address', 45)->nullable();
                $table->text('user_agent')->nullable();
                $table->longText('payload');
                $table->unsignedInteger('last_activity')->index();

            });
        }

        if (!Schema::hasTable('cache')) {
            Schema::create('cache', function (Blueprint $table): void {
                $table->string('key')->primary();
                $table->mediumText('value');
                $table->integer('expiration');

            });
        }

        if (!Schema::hasTable('cache_locks')) {
            Schema::create('cache_locks', function (Blueprint $table): void {
                $table->string('key')->primary();
                $table->string('owner');
                $table->integer('expiration');

            });
        }

        if (!Schema::hasTable('jobs')) {
            Schema::create('jobs', function (Blueprint $table): void {
                $table->bigIncrements('id');
                $table->string('queue')->index();
                $table->longText('payload');
                $table->unsignedTinyInteger('attempts');
                $table->unsignedInteger('reserved_at')->nullable();
                $table->unsignedInteger('available_at');
                $table->unsignedInteger('created_at');

            });
        }

        if (!Schema::hasTable('job_batches')) {
            Schema::create('job_batches', function (Blueprint $table): void {
                $table->string('id')->primary();
                $table->string('name');
                $table->integer('total_jobs');
                $table->integer('pending_jobs');
                $table->integer('failed_jobs');
                $table->longText('failed_job_ids');
                $table->mediumText('options')->nullable();
                $table->integer('cancelled_at')->nullable();
                $table->integer('created_at');
                $table->integer('finished_at')->nullable();

            });
        }

        if (!Schema::hasTable('failed_jobs')) {
            Schema::create('failed_jobs', function (Blueprint $table): void {
                $table->id();
                $table->string('uuid')->unique();
                $table->text('connection');
                $table->text('queue');
                $table->longText('payload');
                $table->longText('exception');
                $table->timestamp('failed_at')->useCurrent();

            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('failed_jobs');
        Schema::dropIfExists('job_batches');
        Schema::dropIfExists('jobs');
        Schema::dropIfExists('cache_locks');
        Schema::dropIfExists('cache');
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('activity_logs');
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('receipts');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('incident_updates');
        Schema::dropIfExists('incidents');
        Schema::dropIfExists('maintenance_updates');
        Schema::dropIfExists('maintenance_requests');
        Schema::dropIfExists('visitor_logs');
        Schema::dropIfExists('visitors');
        Schema::dropIfExists('room_allocations');
        Schema::dropIfExists('resident_documents');
        Schema::dropIfExists('emergency_contacts');
        Schema::dropIfExists('residents');
        Schema::dropIfExists('beds');
        Schema::dropIfExists('rooms');
        Schema::dropIfExists('accommodation_blocks');
        Schema::dropIfExists('subscriptions');
        Schema::dropIfExists('personal_access_tokens');
        Schema::dropIfExists('auth_challenges');
        Schema::dropIfExists('tenant_invitations');
        Schema::dropIfExists('users');
        Schema::dropIfExists('permission_role');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('roles');
        Schema::dropIfExists('tenants');
    }
};
