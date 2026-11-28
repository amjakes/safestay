<?php

namespace App\Services;

use App\Contracts\Payments\PaymentStrategy;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Receipt;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class PaymentService
{
    /** @param array<PaymentStrategy> $strategies */
    public function __construct(private readonly array $strategies) {}

    public function record(array $data, User $actor): Payment
    {
        $strategy = collect($this->strategies)->first(fn (PaymentStrategy $item): bool => $item->method() === $data['method']);
        if (!$strategy) throw ValidationException::withMessages(['method' => ['Unsupported payment method.']]);
        $strategy->validate($data);

        return DB::transaction(function () use ($data, $actor): Payment {
            $invoice = isset($data['invoice_id']) ? Invoice::lockForUpdate()->findOrFail($data['invoice_id']) : null;
            if ($invoice && (int) $invoice->resident_id !== (int) $data['resident_id']) throw ValidationException::withMessages(['invoice_id' => ['Invoice must belong to the selected resident.']]);
            if ($invoice && (float) $data['amount'] > (float) $invoice->balance) throw ValidationException::withMessages(['amount' => ['Payment amount exceeds the invoice balance.']]);
            $payment = Payment::create(['resident_id' => $data['resident_id'], 'invoice_id' => $data['invoice_id'] ?? null, 'recorded_by' => $actor->id, 'reference' => 'PAY-'.strtoupper(Str::random(12)), 'method' => $data['method'], 'provider_reference' => $data['provider_reference'] ?? null, 'amount' => $data['amount'], 'currency' => $data['currency'] ?? 'KES', 'status' => 'completed', 'paid_at' => now(), 'notes' => $data['notes'] ?? null]);
            if ($invoice) {
                $balance = round((float) $invoice->balance - (float) $payment->amount, 2);
                $invoice->update(['balance' => $balance, 'status' => $balance === 0.0 ? 'paid' : 'partial']);
            }
            Receipt::create(['payment_id' => $payment->id, 'receipt_number' => 'RCT-'.strtoupper(Str::random(12)), 'issued_at' => now(), 'snapshot' => ['payment_reference' => $payment->reference, 'amount' => $payment->amount, 'currency' => $payment->currency, 'method' => $payment->method, 'resident_id' => $payment->resident_id, 'invoice_id' => $payment->invoice_id]]);
            app(AuditLogger::class)->record('payment.recorded', $payment, ['amount' => $payment->amount, 'method' => $payment->method], userId: $actor->id);
            return $payment->load('receipt');
        });
    }
}
