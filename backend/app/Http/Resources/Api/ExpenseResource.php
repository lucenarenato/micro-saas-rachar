<?php

declare(strict_types=1);

namespace App\Http\Resources\Api;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ExpenseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'group_id'   => $this->group_id,
            'description'=> $this->description,
            'amount'     => $this->amount,
            'paid_by'    => $this->paid_by,
            'split_type' => $this->split_type,
            'category'   => $this->category,
            'date'       => $this->date?->toDateString(),
            'notes'      => $this->notes,
            'created_by' => $this->created_by,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'payer'      => $this->whenLoaded('payer', fn () => new GroupMemberResource($this->payer)),
            'splits'     => ExpenseSplitResource::collection($this->whenLoaded('splits')),
        ];
    }
}
