<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Bed;
use App\Models\Incident;
use App\Models\IncidentUpdate;
use App\Models\MaintenanceRequest;
use App\Models\MaintenanceUpdate;
use App\Models\RoomAllocation;
use App\Models\Visitor;
use App\Models\VisitorLog;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class WorkflowController extends Controller
{
    public function visitorLogs(Visitor $visitor): JsonResponse
    {
        $this->authorize('view', $visitor);
        return ApiResponse::success($visitor->logs()->latest('occurred_at')->paginate(50));
    }

    public function maintenanceUpdates(MaintenanceRequest $maintenanceRequest): JsonResponse
    {
        $this->authorize('view', $maintenanceRequest);
        return ApiResponse::success($maintenanceRequest->updates()->with('user')->latest()->paginate(50));
    }

    public function incidentUpdates(Incident $incident): JsonResponse
    {
        $this->authorize('view', $incident);
        return ApiResponse::success($incident->updates()->with('user')->latest()->paginate(50));
    }

    public function checkIn(Request $request, Visitor $visitor): JsonResponse
    {
        $this->authorize('update', $visitor);
        abort_unless($visitor->status === 'registered', 422, 'Visitor must be registered before check-in.');
        DB::transaction(function () use ($visitor, $request): void {
            $visitor->update(['status' => 'checked_in']);
            VisitorLog::create(['visitor_id' => $visitor->id, 'recorded_by' => $request->user()->id, 'event' => 'check_in', 'occurred_at' => now()]);
            app(\App\Services\AuditLogger::class)->record('visitor.checked_in', $visitor, [], $request);
        });
        return ApiResponse::success($visitor->fresh(), 'Visitor checked in.');
    }

    public function checkOut(Request $request, Visitor $visitor): JsonResponse
    {
        $this->authorize('update', $visitor);
        abort_unless($visitor->status === 'checked_in', 422, 'Visitor is not checked in.');
        DB::transaction(function () use ($visitor, $request): void {
            $visitor->update(['status' => 'checked_out']);
            VisitorLog::create(['visitor_id' => $visitor->id, 'recorded_by' => $request->user()->id, 'event' => 'check_out', 'occurred_at' => now()]);
            app(\App\Services\AuditLogger::class)->record('visitor.checked_out', $visitor, [], $request);
        });
        return ApiResponse::success($visitor->fresh(), 'Visitor checked out.');
    }

    public function vacate(Request $request, RoomAllocation $allocation): JsonResponse
    {
        $this->authorize('update', $allocation);
        $updated = DB::transaction(function () use ($allocation, $request): RoomAllocation {
            $lockedAllocation = RoomAllocation::lockForUpdate()->findOrFail($allocation->id);
            abort_unless($lockedAllocation->status === 'active', 422, 'Allocation is not active.');
            $bed = Bed::lockForUpdate()->findOrFail($lockedAllocation->bed_id);
            $lockedAllocation->update(['status' => 'vacated', 'vacated_at' => now(), 'ends_at' => now()->toDateString()]);
            $bed->update(['status' => 'available']);
            app(\App\Services\AuditLogger::class)->record('allocation.vacated', $lockedAllocation, [], $request);
            return $lockedAllocation;
        });
        return ApiResponse::success($updated->fresh(), 'Bed vacated.');
    }

    public function transfer(Request $request, RoomAllocation $allocation): JsonResponse
    {
        $this->authorize('update', $allocation);
        $data = $request->validate(['bed_id' => ['required', 'integer'], 'starts_at' => ['sometimes', 'date'], 'monthly_rate' => ['sometimes', 'numeric', 'min:0'], 'notes' => ['nullable', 'string']]);
        $next = DB::transaction(function () use ($allocation, $data, $request) {
            $oldAllocation = RoomAllocation::lockForUpdate()->findOrFail($allocation->id);
            abort_unless($oldAllocation->status === 'active', 422, 'Only an active allocation can be transferred.');
            $lockedBed = Bed::lockForUpdate()->findOrFail($data['bed_id']);
            abort_unless($lockedBed->id !== $oldAllocation->bed_id, 422, 'The destination must be a different bed.');
            abort_unless($lockedBed->status === 'available', 422, 'The destination bed was allocated by another request.');
            $oldBed = Bed::lockForUpdate()->findOrFail($oldAllocation->bed_id);
            $oldAllocation->update(['status' => 'transferred', 'vacated_at' => now(), 'ends_at' => now()->toDateString()]);
            $oldBed->update(['status' => 'available']);
            $newAllocation = RoomAllocation::create(['resident_id' => $oldAllocation->resident_id, 'bed_id' => $lockedBed->id, 'allocated_by' => $request->user()->id, 'starts_at' => $data['starts_at'] ?? now()->toDateString(), 'status' => 'active', 'monthly_rate' => $data['monthly_rate'] ?? $oldAllocation->monthly_rate, 'notes' => $data['notes'] ?? 'Transferred from allocation '.$oldAllocation->id]);
            $lockedBed->update(['status' => 'occupied']);
            app(\App\Services\AuditLogger::class)->record('allocation.transferred', $newAllocation, ['from_allocation_id' => $oldAllocation->id, 'from_bed_id' => $oldBed->id, 'to_bed_id' => $lockedBed->id], $request);
            return $newAllocation;
        });
        return ApiResponse::created($next, 'Resident transferred to the new bed.');
    }

    public function maintenanceUpdate(Request $request, MaintenanceRequest $maintenanceRequest): JsonResponse
    {
        $this->authorize('update', $maintenanceRequest);
        $data = $request->validate(['status' => ['required', 'in:open,assigned,in_progress,resolved,closed'], 'message' => ['nullable', 'string', 'max:5000'], 'assigned_to' => ['nullable', 'integer', 'exists:users,id']]);
        if (isset($data['assigned_to'])) abort_unless(\App\Models\User::where('tenant_id', $request->user()->tenant_id)->whereKey($data['assigned_to'])->exists(), 422, 'Assigned user must belong to this tenant.');
        $oldStatus = $maintenanceRequest->status;
        DB::transaction(function () use ($maintenanceRequest, $data, $oldStatus, $request): void {
            $maintenanceRequest->update(['status' => $data['status'], 'assigned_to' => $data['assigned_to'] ?? $maintenanceRequest->assigned_to, 'closed_at' => in_array($data['status'], ['resolved', 'closed'], true) ? now() : null]);
            MaintenanceUpdate::create(['maintenance_request_id' => $maintenanceRequest->id, 'user_id' => $request->user()->id, 'from_status' => $oldStatus, 'to_status' => $data['status'], 'message' => $data['message'] ?? null]);
            app(\App\Services\AuditLogger::class)->record('maintenance.status_changed', $maintenanceRequest, ['from' => $oldStatus, 'to' => $data['status']], $request);
        });
        return ApiResponse::success($maintenanceRequest->fresh());
    }

    public function incidentUpdate(Request $request, Incident $incident): JsonResponse
    {
        $this->authorize('update', $incident);
        $data = $request->validate(['status' => ['required', 'in:reported,investigating,resolved,closed'], 'security_note' => ['nullable', 'string'], 'resolution_note' => ['nullable', 'string']]);
        $oldStatus = $incident->status;
        DB::transaction(function () use ($incident, $data, $oldStatus, $request): void {
            $incident->update(['status' => $data['status'], 'security_notes' => $data['security_note'] ?? $incident->security_notes, 'resolution' => $data['resolution_note'] ?? $incident->resolution, 'resolved_at' => in_array($data['status'], ['resolved', 'closed'], true) ? now() : null]);
            IncidentUpdate::create(['incident_id' => $incident->id, 'user_id' => $request->user()->id, 'from_status' => $oldStatus, 'to_status' => $data['status'], 'security_note' => $data['security_note'] ?? null, 'resolution_note' => $data['resolution_note'] ?? null]);
            app(\App\Services\AuditLogger::class)->record('incident.status_changed', $incident, ['from' => $oldStatus, 'to' => $data['status']], $request);
        });
        return ApiResponse::success($incident->fresh());
    }
}
