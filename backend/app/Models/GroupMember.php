<?php

declare(strict_types=1);

namespace App\Models;

use App\Models\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GroupMember extends Model
{
    use HasUuid;

    public $timestamps = false;

    protected $fillable = [
        'group_id',
        'user_id',
        'nickname',
        'is_external',
        'external_email',
        'role',
        'joined_at',
    ];

    protected $casts = [
        'is_external' => 'boolean',
        'joined_at'   => 'datetime',
    ];

    /** @return BelongsTo<Group, $this> */
    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<ExpenseSplit, $this> */
    public function splits(): HasMany
    {
        return $this->hasMany(ExpenseSplit::class, 'member_id');
    }
}
