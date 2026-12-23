<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    protected $fillable = [
        'owner_id',
        'campaign_id',
        'amount',
        'phone_number',
        'provider',
        'status',
        'reference_id',
        'idempotency_key',
        'provider_transaction_id',
        'failure_reason',
    ];

    protected function casts(): array
    {
        return ['amount' => 'integer'];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
