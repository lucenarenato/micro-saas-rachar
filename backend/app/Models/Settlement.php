<?php

declare(strict_types=1);

namespace App\Models;

use App\Models\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Settlement extends Model
{
    use HasUuid;

    public $timestamps = false;

    protected $fillable = [
        'group_id',
        'payer_id',
        'receiver_id',
        'amount',
        'notes',
        'settled_at',
        'created_by',
    ];

    protected $casts = [
        'amount'      => 'float',
        'settled_at'  => 'datetime',
    ];

    /** @return BelongsTo<Group, $this> */
    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /** @return BelongsTo<GroupMember, $this> */
    public function payer(): BelongsTo
    {
        return $this->belongsTo(GroupMember::class, 'payer_id');
    }

    /** @return BelongsTo<GroupMember, $this> */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(GroupMember::class, 'receiver_id');
    }
}
