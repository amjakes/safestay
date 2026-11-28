<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

final class DomainActionRecorded
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public readonly string $event, public readonly int $tenantId, public readonly array $payload = []) {}
}
