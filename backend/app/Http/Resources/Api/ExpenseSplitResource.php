<?php

declare(strict_types=1);

namespace App\Http\Resources\Api;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ExpenseSplitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'expense_id' => $this->expense_id,
            'member_id'  => $this->member_id,
            'amount'     => $this->amount,
            'percentage' => $this->percentage,
            'member'     => $this->whenLoaded('member', fn () => new GroupMemberResource($this->member)),
        ];
    }
}
