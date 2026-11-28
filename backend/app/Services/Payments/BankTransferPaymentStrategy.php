<?php

namespace App\Services\Payments;

final class BankTransferPaymentStrategy extends ReferencePaymentStrategy
{
    public function method(): string { return 'bank_transfer'; }
}
