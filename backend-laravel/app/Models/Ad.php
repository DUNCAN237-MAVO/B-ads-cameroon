<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Ad extends Model
{
    protected $fillable = [
        'shop_name',
        'headline',
        'description',
        'media_url',
        'city',
        'target',
        'whatsapp',
        'budget',
        'status',
        'rejection_reason',
    ];

    protected function casts(): array
    {
        return [
            'budget' => 'integer',
            'spent' => 'integer',
            'views' => 'integer',
            'clicks' => 'integer',
            'whatsapp_clicks' => 'integer',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }
}
