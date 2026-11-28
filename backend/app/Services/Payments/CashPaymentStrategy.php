<?php

namespace App\Services\Payments;

final class CashPaymentStrategy extends ReferencePaymentStrategy
{
    public function method(): string { return 'cash'; }
}
