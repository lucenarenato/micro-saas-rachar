<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\GroupMemberResource;
use App\Models\Group;
use App\Models\GroupMember;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class GroupMemberController extends Controller
{
    public function index(Request $request, string $groupId): AnonymousResourceCollection
    {
        $this->assertMembership($request, $groupId);

        $members = GroupMember::where('group_id', $groupId)
            ->with('user')
            ->get();

        return GroupMemberResource::collection($members);
    }

    public function store(Request $request, string $groupId): JsonResponse
    {
        $this->assertAdmin($request, $groupId);

        $validated = $request->validate([
            'nickname'       => ['required', 'string', 'max:50'],
            'external_email' => ['nullable', 'email', 'max:255'],
        ]);

        $member = GroupMember::create([
            'group_id'       => $groupId,
            'nickname'       => $validated['nickname'],
            'external_email' => $validated['external_email'] ?? null,
            'is_external'    => true,
            'role'           => 'member',
        ]);

        return response()->json(new GroupMemberResource($member), 201);
    }

    public function destroy(Request $request, string $groupId, string $memberId): JsonResponse
    {
        $this->assertAdmin($request, $groupId);

        GroupMember::where('id', $memberId)
            ->where('group_id', $groupId)
            ->delete();

        return response()->json(null, 204);
    }

    private function assertMembership(Request $request, string $groupId): void
    {
        abort_unless(
            GroupMember::where('group_id', $groupId)->where('user_id', $request->user()->id)->exists(),
            403,
        );
    }

    private function assertAdmin(Request $request, string $groupId): void
    {
        abort_unless(
            GroupMember::where('group_id', $groupId)
                ->where('user_id', $request->user()->id)
                ->where('role', 'admin')
                ->exists(),
            403,
        );
    }
}
