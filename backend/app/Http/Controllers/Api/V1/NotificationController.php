<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return ApiResponse::success($request->user()->notifications()->latest()->paginate(min(max((int) $request->input('per_page', 20), 1), 100)));
    }

    public function markRead(Request $request, string $notification): JsonResponse
    {
        $item = $request->user()->notifications()->whereKey($notification)->firstOrFail();
        if ($item->read_at === null) $item->markAsRead();
        return ApiResponse::success($item->fresh(), 'Notification marked as read.');
    }
}
