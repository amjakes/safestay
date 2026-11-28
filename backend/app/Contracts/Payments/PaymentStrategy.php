<?php

namespace App\Contracts\Payments;

interface PaymentStrategy
{
    public function method(): string;

    public function validate(array $data): void;
}
