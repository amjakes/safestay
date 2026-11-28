<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SubscriptionPlan;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PlanController extends Controller
{
    public function index(): JsonResponse
    {
        return ApiResponse::success(SubscriptionPlan::orderBy('monthly_price')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120'], 'slug' => ['required', 'alpha_dash', 'unique:subscription_plans,slug'], 'max_users' => ['required', 'integer', 'min:1'], 'max_beds' => ['required', 'integer', 'min:1'], 'monthly_price' => ['required', 'numeric', 'min:0'], 'features' => ['nullable', 'array'], 'is_active' => ['sometimes', 'boolean']]);
        return ApiResponse::created(SubscriptionPlan::create($data));
    }

    public function update(Request $request, int $plan): JsonResponse
    {
        $model = SubscriptionPlan::findOrFail($plan);
        $model->update($request->validate(['name' => ['sometimes', 'string', 'max:120'], 'max_users' => ['sometimes', 'integer', 'min:1'], 'max_beds' => ['sometimes', 'integer', 'min:1'], 'monthly_price' => ['sometimes', 'numeric', 'min:0'], 'features' => ['sometimes', 'array'], 'is_active' => ['sometimes', 'boolean'] ]));
        return ApiResponse::success($model->fresh());
    }
}
