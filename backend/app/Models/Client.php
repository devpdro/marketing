<?php

namespace App\Models;

use Database\Factories\ClientFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Client extends Model
{
    /** @use HasFactory<ClientFactory> */
    use HasFactory, SoftDeletes;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = ['id', 'name', 'website', 'notes', 'review', 'profile', 'logo_path', 'status', 'version'];

    protected function casts(): array
    {
        return ['review' => 'array', 'profile' => 'array', 'version' => 'integer'];
    }
}
