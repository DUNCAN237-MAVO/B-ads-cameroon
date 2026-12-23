<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ad;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Ad::query()
            ->where('status', 'ACTIVE')
            ->with('owner:id,name')
            ->latest()
            ->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'advertiser', 403, 'Advertiser access is required.');

        $validated = $request->validate([
            'shop_name' => ['required', 'string', 'max:100'],
            'headline' => ['required', 'string', 'max:140'],
            'description' => ['required', 'string', 'max:1000'],
            'media_url' => ['nullable', 'url', 'max:2048'],
            'city' => ['required', Rule::in(['Buea', 'Douala', 'Yaounde', 'All Cameroon'])],
            'target' => ['required', Rule::in(['All', 'Men', 'Women'])],
            'whatsapp' => ['required', 'string', 'max:24'],
            'budget' => ['required', 'integer', Rule::in([5000, 10000, 20000])],
        ]);

        $ad = $request->user()->ads()->create($validated);

        return response()->json($ad, 201);
    }

    public function mine(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'advertiser', 403, 'Advertiser access is required.');

        return response()->json(Ad::query()
            ->where('owner_id', $request->user()->id)
            ->latest()
            ->get());
    }
}
