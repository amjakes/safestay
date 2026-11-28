<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class ResourceRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        $rules = match ($this->route('resource')) {
            'blocks' => ['name' => ['required', 'string', 'max:160'], 'code' => ['required', 'string', 'max:32'], 'address' => ['nullable', 'string'], 'description' => ['nullable', 'string'], 'is_active' => ['sometimes', 'boolean']],
            'rooms' => ['accommodation_block_id' => ['required', 'integer', 'exists:accommodation_blocks,id'], 'number' => ['required', 'string', 'max:32'], 'room_type' => ['sometimes', 'string', 'max:48'], 'floor' => ['nullable', 'integer', 'min:0'], 'notes' => ['nullable', 'string'], 'is_active' => ['sometimes', 'boolean']],
            'beds' => ['room_id' => ['required', 'integer', 'exists:rooms,id'], 'label' => ['required', 'string', 'max:32'], 'status' => ['sometimes', 'in:available,maintenance'], 'monthly_rate' => ['required', 'numeric', 'min:0']],
            'residents' => ['resident_number' => ['required', 'string', 'max:48'], 'first_name' => ['required', 'string'], 'last_name' => ['required', 'string'], 'email' => ['nullable', 'email'], 'phone' => ['nullable', 'string'], 'date_of_birth' => ['nullable', 'date'], 'gender' => ['nullable', 'string'], 'status' => ['sometimes', 'in:active,inactive,graduated,evicted'], 'joined_at' => ['nullable', 'date'], 'metadata' => ['nullable', 'array']],
            'visitors' => ['resident_id' => ['nullable', 'integer'], 'name' => ['required', 'string'], 'phone' => ['nullable', 'string'], 'identification_type' => ['nullable', 'string'], 'identification_reference' => ['nullable', 'string'], 'purpose' => ['required', 'string']],
            'maintenance-requests' => ['resident_id' => ['nullable', 'integer'], 'bed_id' => ['nullable', 'integer'], 'assigned_to' => ['nullable', 'integer'], 'title' => ['required', 'string'], 'description' => ['required', 'string'], 'priority' => ['sometimes', 'in:low,medium,high,critical']],
            'incidents' => ['resident_id' => ['nullable', 'integer'], 'reference' => ['nullable', 'string', 'max:48'], 'title' => ['required', 'string'], 'description' => ['required', 'string'], 'category' => ['sometimes', 'string'], 'severity' => ['sometimes', 'in:low,medium,high,critical']],
            'invoices' => ['resident_id' => ['required', 'integer'], 'invoice_number' => ['required', 'string'], 'issued_at' => ['required', 'date'], 'due_at' => ['required', 'date'], 'subtotal' => ['required', 'numeric', 'min:0'], 'tax' => ['sometimes', 'numeric', 'min:0'], 'total' => ['required', 'numeric', 'min:0'], 'balance' => ['required', 'numeric', 'min:0'], 'currency' => ['sometimes', 'size:3'], 'status' => ['sometimes', 'in:unpaid,partial,paid,overdue,void'], 'line_items' => ['required', 'array']],
            'payments' => ['resident_id' => ['required', 'integer'], 'invoice_id' => ['nullable', 'integer'], 'method' => ['required', 'in:mpesa,card,cash,bank_transfer'], 'provider_reference' => ['nullable', 'string'], 'amount' => ['required', 'numeric', 'gt:0'], 'currency' => ['sometimes', 'size:3'], 'notes' => ['nullable', 'string']],
            'allocations' => ['resident_id' => ['required', 'integer'], 'bed_id' => ['required', 'integer'], 'starts_at' => ['required', 'date'], 'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'], 'monthly_rate' => ['required', 'numeric', 'min:0'], 'notes' => ['nullable', 'string']],
            'emergency-contacts' => ['resident_id' => ['required', 'integer'], 'name' => ['required', 'string'], 'relationship' => ['required', 'string', 'max:48'], 'phone' => ['required', 'string', 'max:32'], 'email' => ['nullable', 'email'], 'is_primary' => ['sometimes', 'boolean']],
            default => [],
        };
        if ($this->isMethod('PUT') || $this->isMethod('PATCH')) {
            foreach ($rules as $field => $fieldRules) $rules[$field] = array_merge(['sometimes'], $fieldRules);
        }
        return $rules;
    }
}
