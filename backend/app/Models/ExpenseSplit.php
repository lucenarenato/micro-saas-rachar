<?php

declare(strict_types=1);

namespace App\Models;

use App\Models\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpenseSplit extends Model
{
    use HasUuid;

    public $timestamps = false;

    protected $fillable = [
        'expense_id',
        'member_id',
        'amount',
        'percentage',
    ];

    protected $casts = [
        'amount'     => 'float',
        'percentage' => 'float',
    ];

    /** @return BelongsTo<Expense, $this> */
    public function expense(): BelongsTo
    {
        return $this->belongsTo(Expense::class);
    }

    /** @return BelongsTo<GroupMember, $this> */
    public function member(): BelongsTo
    {
        return $this->belongsTo(GroupMember::class, 'member_id');
    }
}
