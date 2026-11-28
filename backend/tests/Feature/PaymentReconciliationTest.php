<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\Resident;
use App\Models\Role;
use App\Models\Tenant;
use App\Models\User;
use App\Services\PaymentService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class PaymentReconciliationTest extends TestCase
{
    use RefreshDatabase;

    public function test_payment_updates_invoice_balance_and_creates_receipt(): void
    {
        $this->seed();
        $tenant = Tenant::factory()->create();
        $admin = User::create(['tenant_id' => $tenant->id, 'role_id' => Role::where('slug', 'tenant_admin')->value('id'), 'name' => 'Admin', 'email' => 'admin-payment@example.test', 'password' => 'Password123!', 'status' => 'active']);

        $payment = app(TenantContext::class)->run($tenant, function () use ($admin) {
            $resident = Resident::create(['resident_number' => 'RES-10001', 'first_name' => 'Test', 'last_name' => 'Resident', 'status' => 'active']);
            $invoice = Invoice::create(['resident_id' => $resident->id, 'invoice_number' => 'INV-10001', 'issued_at' => now()->toDateString(), 'due_at' => now()->addDays(7)->toDateString(), 'subtotal' => 1000, 'tax' => 0, 'total' => 1000, 'balance' => 1000, 'currency' => 'KES', 'status' => 'unpaid', 'line_items' => [['description' => 'Rent', 'amount' => 1000]]]);
            return [app(PaymentService::class)->record(['resident_id' => $resident->id, 'invoice_id' => $invoice->id, 'method' => 'cash', 'amount' => 250], $admin), $invoice->id];
        });

        [$recorded, $invoiceId] = $payment;
        $invoice = app(TenantContext::class)->run($tenant, fn () => Invoice::findOrFail($invoiceId));
        $this->assertSame('partial', $invoice->status);
        $this->assertSame('750.00', $invoice->balance);
        $this->assertNotNull($recorded->receipt);
    }
}
