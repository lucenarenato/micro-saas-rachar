<?php

declare(strict_types=1);

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

class StoreSettlementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'payer_id'    => ['required', 'uuid', 'exists:group_members,id'],
            'receiver_id' => ['required', 'uuid', 'exists:group_members,id', 'different:payer_id'],
            'amount'      => ['required', 'numeric', 'min:0.01'],
            'notes'       => ['nullable', 'string', 'max:1000'],
        ];
    }
}
