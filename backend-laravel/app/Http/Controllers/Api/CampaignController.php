<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ad;
use App\Models\Campaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CampaignController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $campaigns = Campaign::query()
            ->where('owner_id', $request->user()->id)
            ->with('ad:id,headline')
            ->latest()
            ->get()
            ->map(fn (Campaign $campaign) => $this->campaignResponse($campaign));

        return response()->json($campaigns);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'advertiser', 403, 'Advertiser access is required.');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'ad_id' => ['required', 'integer', 'exists:ads,id'],
            'budget' => ['required', 'integer', Rule::in([5000, 10000, 20000])],
        ]);
        $ad = Ad::query()
            ->whereKey($validated['ad_id'])
            ->where('owner_id', $request->user()->id)
            ->first();

        if (!$ad) {
            return response()->json(['message' => 'You can only campaign your own ads.'], 404);
        }
        if ($validated['budget'] > $ad->budget) {
            return response()->json(['message' => 'Campaign budget cannot exceed the ad budget.'], 422);
        }

        $campaign = Campaign::query()->create([
            'owner_id' => $request->user()->id,
            'ad_id' => $ad->id,
            'name' => trim($validated['name']),
            'budget' => $validated['budget'],
            'status' => 'DRAFT',
        ])->load('ad:id,headline');

        return response()->json($this->campaignResponse($campaign), 201);
    }

    private function campaignResponse(Campaign $campaign): array
    {
        return [
            'id' => $campaign->id,
            'name' => $campaign->name,
            'adId' => $campaign->ad_id,
            'adHeadline' => $campaign->ad->headline,
            'budget' => $campaign->budget,
            'status' => $campaign->status,
        ];
    }
}
