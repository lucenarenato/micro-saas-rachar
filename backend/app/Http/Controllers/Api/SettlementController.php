<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreSettlementRequest;
use App\Http\Resources\Api\SettlementResource;
use App\Models\GroupMember;
use App\Models\Settlement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SettlementController extends Controller
{
    public function index(Request $request, string $groupId): AnonymousResourceCollection
    {
        $this->assertMembership($request, $groupId);

        $settlements = Settlement::where('group_id', $groupId)
            ->with(['payer', 'receiver'])
            ->orderByDesc('settled_at')
            ->get();

        return SettlementResource::collection($settlements);
    }

    public function store(StoreSettlementRequest $request, string $groupId): JsonResponse
    {
        $this->assertMembership($request, $groupId);

        $settlement = Settlement::create([
            'group_id'    => $groupId,
            'payer_id'    => $request->payer_id,
            'receiver_id' => $request->receiver_id,
            'amount'      => $request->amount,
            'notes'       => $request->notes,
            'created_by'  => $request->user()->id,
        ]);

        return response()->json(
            new SettlementResource($settlement->load(['payer', 'receiver'])),
            201,
        );
    }

    private function assertMembership(Request $request, string $groupId): void
    {
        abort_unless(
            GroupMember::where('group_id', $groupId)->where('user_id', $request->user()->id)->exists(),
            403,
        );
    }
}
