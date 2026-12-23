<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ad;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()?->role === 'admin', 403, 'Administrator access is required.');

        return response()->json(Ad::query()->with('owner:id,name,email')->latest()->paginate(25));
    }

    public function approve(Request $request, Ad $ad): JsonResponse
    {
        abort_unless($request->user()?->role === 'admin', 403, 'Administrator access is required.');

        $ad->forceFill([
            'status' => 'ACTIVE',
            'rejection_reason' => null,
        ])->save();

        return response()->json($ad->fresh('owner:id,name'));
    }

    public function reject(Request $request, Ad $ad): JsonResponse
    {
        abort_unless($request->user()?->role === 'admin', 403, 'Administrator access is required.');

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);
        $ad->forceFill([
            'status' => 'REJECTED',
            'rejection_reason' => $validated['reason'],
        ])->save();

        return response()->json($ad->fresh('owner:id,name'));
    }
}
