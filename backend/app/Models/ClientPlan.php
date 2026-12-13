<?php

namespace App\Models;

use Database\Factories\ClientPlanFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClientPlan extends Model
{
    /** @use HasFactory<ClientPlanFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'client_id', 'period_month', 'status', 'objective', 'success_measure',
        'priority_offer', 'audience', 'key_message', 'channels', 'context_snapshot',
        'items', 'version',
    ];

    protected function casts(): array
    {
        return ['context_snapshot' => 'array', 'items' => 'array', 'version' => 'integer'];
    }
}
