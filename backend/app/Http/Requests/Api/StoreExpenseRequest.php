<?php

declare(strict_types=1);

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

class StoreExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'description' => ['required', 'string', 'max:255'],
            'amount'      => ['required', 'numeric', 'min:0.01'],
            'paid_by'     => ['required', 'uuid', 'exists:group_members,id'],
            'split_type'  => ['required', 'in:equal,custom,percentage'],
            'category'    => ['sometimes', 'string', 'max:50'],
            'date'        => ['required', 'date_format:Y-m-d'],
            'notes'       => ['nullable', 'string', 'max:1000'],
            'splits'      => ['sometimes', 'array'],
            'splits.*.member_id' => ['required_with:splits', 'uuid', 'exists:group_members,id'],
            'splits.*.amount'    => ['required_with:splits', 'numeric', 'min:0'],
        ];
    }
}
