<?php

namespace App\Services\Payments;

final class CardPaymentStrategy extends ReferencePaymentStrategy
{
    public function method(): string { return 'card'; }
}
