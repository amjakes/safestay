<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ResourceRequest;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ResourceController extends Controller
{
    private const MAP = [
        'blocks' => \App\Models\AccommodationBlock::class, 'rooms' => \App\Models\Room::class, 'beds' => \App\Models\Bed::class,
        'residents' => \App\Models\Resident::class, 'visitors' => \App\Models\Visitor::class, 'maintenance-requests' => \App\Models\MaintenanceRequest::class,
        'incidents' => \App\Models\Incident::class, 'invoices' => \App\Models\Invoice::class, 'payments' => \App\Models\Payment::class,
        'allocations' => \App\Models\RoomAllocation::class, 'emergency-contacts' => \App\Models\EmergencyContact::class,
    ];

    public function index(Request $request, string $resource): JsonResponse
    {
        $model = $this->model($resource);
        $this->authorize('viewAny', $model);
        $query = $model::query();
        if ($request->user()->hasRole('resident')) {
            $residentId = \App\Models\Resident::where('user_id', $request->user()->id)->value('id');
            if ($resource === 'residents') $query->where('user_id', $request->user()->id);
            elseif (in_array($resource, ['allocations', 'payments', 'invoices', 'maintenance-requests', 'visitors'], true)) $query->where('resident_id', $residentId ?? 0);
            else abort(403, 'This resource is not available to residents.');
        }
        $columns = \Illuminate\Support\Facades\Schema::getColumnListing($model->getTable());
        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($builder) use ($columns, $search): void {
                foreach (array_intersect(['name', 'title', 'number', 'code', 'email', 'first_name', 'last_name', 'resident_number', 'reference', 'status'], $columns) as $column) $builder->orWhere($column, 'like', '%'.$search.'%');
            });
        }
        foreach (array_intersect(array_keys($request->query()), $columns) as $column) if ($column !== 'tenant_id') $query->where($column, $request->query($column));
        $sort = in_array($request->input('sort'), $columns, true) ? $request->input('sort') : 'created_at';
        $rows = $query->orderBy($sort, $request->input('direction') === 'asc' ? 'asc' : 'desc')->paginate(min(max((int) $request->input('per_page', 15), 1), 100));
        return ApiResponse::success($rows);
    }

    public function store(ResourceRequest $request, string $resource): JsonResponse
    {
        $model = $this->model($resource);
        $this->authorize('create', $model);
        $data = $request->validated();
        $this->assertRelatedRecordsBelongToTenant($data);
        $this->assertInvoiceTotals($model, $data);
        if ($model instanceof \App\Models\MaintenanceRequest && $request->user()->hasRole('resident')) {
            $residentId = \App\Models\Resident::where('user_id', $request->user()->id)->value('id');
            abort_unless($residentId && (!isset($data['resident_id']) || (int) $data['resident_id'] === (int) $residentId), 403);
            $data['resident_id'] = $residentId;
        }
        $this->applyActorFields($model, $data, $request);
        if ($model instanceof \App\Models\Payment) {
            $item = app(\App\Services\PaymentService::class)->record($data, $request->user());
        } elseif ($model instanceof \App\Models\RoomAllocation) {
            $item = \Illuminate\Support\Facades\DB::transaction(function () use ($model, $data, $request) {
                $bed = \App\Models\Bed::lockForUpdate()->findOrFail($data['bed_id']);
                abort_unless($bed->status === 'available', 422, 'The selected bed is not available.');
                $data['allocated_by'] = $request->user()->id;
                $data['status'] = 'active';
                $allocation = $model::create($data);
                $bed->update(['status' => 'occupied']);
                app(\App\Services\AuditLogger::class)->record('allocation.created', $allocation, [], $request);
                return $allocation;
            });
        } else {
            $item = $model::create($data);
        }
        if (!$item instanceof \App\Models\Payment && !$item instanceof \App\Models\RoomAllocation) {
            app(\App\Services\AuditLogger::class)->record($resource.'.created', $item, [], $request);
        }
        return ApiResponse::created($item, 'Created.');
    }

    public function show(string $resource, int $id): JsonResponse
    {
        $item = ($this->model($resource))::findOrFail($id);
        $this->authorize('view', $item);
        return ApiResponse::success($item);
    }

    public function update(ResourceRequest $request, string $resource, int $id): JsonResponse
    {
        $model = $this->model($resource);
        $item = $model::findOrFail($id);
        $this->authorize('update', $item);
        abort_if($item instanceof \App\Models\RoomAllocation || $item instanceof \App\Models\Invoice, 422, 'Use a dedicated workflow for this resource.');
        $data = $request->validated();
        $this->assertRelatedRecordsBelongToTenant($data);
        $item->update($data);
        app(\App\Services\AuditLogger::class)->record($resource.'.updated', $item, [], $request);
        return ApiResponse::success($item->fresh());
    }

    public function destroy(Request $request, string $resource, int $id): JsonResponse
    {
        $item = ($this->model($resource))::findOrFail($id);
        $this->authorize('delete', $item);
        $item->delete();
        app(\App\Services\AuditLogger::class)->record($resource.'.deleted', $item, [], $request);
        return ApiResponse::success(null, 'Deleted.');
    }

    private function model(string $resource): Model
    {
        abort_unless(isset(self::MAP[$resource]), 404);
        return new (self::MAP[$resource]);
    }

    private function applyActorFields(Model $model, array &$data, Request $request): void
    {
        if ($model instanceof \App\Models\RoomAllocation) { $data['allocated_by'] = $request->user()->id; $data['status'] = 'active'; }
        if ($model instanceof \App\Models\Visitor) { $data['registered_by'] = $request->user()->id; $data['status'] = 'registered'; }
        if ($model instanceof \App\Models\MaintenanceRequest) { $data['reported_by'] = $request->user()->id; $data['status'] = 'open'; }
        if ($model instanceof \App\Models\Incident) { $data['reported_by'] = $request->user()->id; $data['status'] = 'reported'; }
        if ($model instanceof \App\Models\Bed) $data['status'] = 'available';
        if ($model instanceof \App\Models\Payment) { $data['recorded_by'] = $request->user()->id; $data['reference'] = 'PAY-'.strtoupper(\Illuminate\Support\Str::random(12)); $data['paid_at'] = now(); $data['status'] = 'completed'; }
        if ($model instanceof \App\Models\Incident && empty($data['reference'])) $data['reference'] = 'INC-'.strtoupper(\Illuminate\Support\Str::random(10));
    }

    private function assertRelatedRecordsBelongToTenant(array $data): void
    {
        $tenantId = app(\App\Support\Tenancy\TenantContext::class)->id();
        $relations = ['accommodation_block_id' => 'accommodation_blocks', 'room_id' => 'rooms', 'resident_id' => 'residents', 'bed_id' => 'beds', 'assigned_to' => 'users', 'invoice_id' => 'invoices'];
        foreach ($relations as $field => $table) {
            if (!isset($data[$field])) continue;
            $query = \Illuminate\Support\Facades\DB::table($table)->where('id', $data[$field]);
            $query->where('tenant_id', $tenantId);
            abort_unless($query->exists(), 422, "The selected {$field} is invalid for this tenant.");
        }
    }

    private function assertInvoiceTotals(Model $model, array $data): void
    {
        if (!$model instanceof \App\Models\Invoice) return;
        $subtotal = (float) ($data['subtotal'] ?? $model->getAttribute('subtotal') ?? 0);
        $tax = (float) ($data['tax'] ?? $model->getAttribute('tax') ?? 0);
        $total = (float) ($data['total'] ?? $model->getAttribute('total') ?? 0);
        $balance = (float) ($data['balance'] ?? $model->getAttribute('balance') ?? 0);
        abort_if(round($subtotal + $tax, 2) !== round($total, 2), 422, 'Invoice total must equal subtotal plus tax.');
        abort_if($balance > $total, 422, 'Invoice balance cannot exceed total.');
    }
}
