<?php

namespace App\Services\Payments;

use App\Contracts\Payments\PaymentStrategy;
use Illuminate\Validation\ValidationException;

abstract class ReferencePaymentStrategy implements PaymentStrategy
{
    public function validate(array $data): void
    {
        if ($this->method() !== 'cash' && empty($data['provider_reference'])) {
            throw ValidationException::withMessages(['provider_reference' => ['A provider reference is required for this payment method.']]);
        }
    }
}
