<?php

namespace Database\Factories;

use App\Models\Client;
use App\Models\ClientPlan;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ClientPlan>
 */
class ClientPlanFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'id' => (string) Str::uuid(),
            'client_id' => Client::factory(),
            'period_month' => now()->startOfMonth()->toDateString(),
            'status' => 'draft',
            'objective' => 'Aumentar pedidos de orçamento',
            'success_measure' => 'Pedidos recebidos',
            'priority_offer' => 'Serviço principal',
            'audience' => 'Público prioritário',
            'key_message' => 'Mensagem principal',
            'channels' => 'Instagram',
            'context_snapshot' => [],
            'items' => [],
            'version' => 1,
        ];
    }
}
