<?php

declare(strict_types=1);

namespace App\Http\Resources\Api;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GroupMemberResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'             => $this->id,
            'group_id'       => $this->group_id,
            'user_id'        => $this->user_id,
            'nickname'       => $this->nickname,
            'is_external'    => $this->is_external,
            'external_email' => $this->external_email,
            'role'           => $this->role,
            'joined_at'      => $this->joined_at,
            'profile'        => $this->whenLoaded('user', fn () => new UserResource($this->user)),
        ];
    }
}
