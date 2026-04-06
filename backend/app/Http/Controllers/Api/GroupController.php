<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreGroupRequest;
use App\Http\Resources\Api\GroupResource;
use App\Models\Group;
use App\Models\GroupMember;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class GroupController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $groups = Group::whereHas('members', fn ($q) => $q->where('user_id', $request->user()->id))
            ->with(['members.user'])
            ->orderByDesc('created_at')
            ->get();

        return GroupResource::collection($groups);
    }

    public function store(StoreGroupRequest $request): JsonResponse
    {
        $user = $request->user();

        $group = Group::create([
            'name'        => $request->name,
            'description' => $request->description,
            'currency'    => $request->currency ?? 'BRL',
            'created_by'  => $user->id,
        ]);

        GroupMember::create([
            'group_id'  => $group->id,
            'user_id'   => $user->id,
            'nickname'  => $request->nickname,
            'role'      => 'admin',
        ]);

        $user->increment('groups_created');

        $group->load('members.user');

        return response()->json(new GroupResource($group), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $group = Group::whereHas('members', fn ($q) => $q->where('user_id', $request->user()->id))
            ->with(['members.user'])
            ->findOrFail($id);

        return response()->json(new GroupResource($group));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $group = $this->findGroupAsAdmin($request, $id);

        $validated = $request->validate([
            'name'        => ['sometimes', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
            'currency'    => ['sometimes', 'string', 'size:3'],
        ]);

        $group->update($validated);

        return response()->json(new GroupResource($group->load('members.user')));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $group = $this->findGroupAsAdmin($request, $id);
        $group->delete();

        return response()->json(null, 204);
    }

    public function join(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'invite_code' => ['required', 'string'],
            'nickname'    => ['required', 'string', 'max:50'],
        ]);

        $group = Group::where('invite_code', $validated['invite_code'])->firstOrFail();
        $user  = $request->user();

        $already = GroupMember::where('group_id', $group->id)
            ->where('user_id', $user->id)
            ->exists();

        if ($already) {
            return response()->json(['message' => 'Você já é membro deste grupo.'], 422);
        }

        $member = GroupMember::create([
            'group_id' => $group->id,
            'user_id'  => $user->id,
            'nickname' => $validated['nickname'],
            'role'     => 'member',
        ]);

        return response()->json(['group_member_id' => $member->id], 201);
    }

    public function leave(Request $request, string $id): JsonResponse
    {
        $member = GroupMember::where('group_id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $member->delete();

        return response()->json(null, 204);
    }

    private function findGroupAsAdmin(Request $request, string $id): Group
    {
        return Group::whereHas(
            'members',
            fn ($q) => $q->where('user_id', $request->user()->id)->where('role', 'admin'),
        )->findOrFail($id);
    }
}
