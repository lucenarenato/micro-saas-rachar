<?php

declare(strict_types=1);

namespace App\Http\Resources\Api;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SettlementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'group_id'    => $this->group_id,
            'payer_id'    => $this->payer_id,
            'receiver_id' => $this->receiver_id,
            'amount'      => $this->amount,
            'notes'       => $this->notes,
            'settled_at'  => $this->settled_at,
            'created_by'  => $this->created_by,
            'payer'       => $this->whenLoaded('payer', fn () => new GroupMemberResource($this->payer)),
            'receiver'    => $this->whenLoaded('receiver', fn () => new GroupMemberResource($this->receiver)),
        ];
    }
}
