<?php

namespace App\Services\Payments;

final class MpesaPaymentStrategy extends ReferencePaymentStrategy
{
    public function method(): string { return 'mpesa'; }
}
