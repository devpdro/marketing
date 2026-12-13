<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\ClientPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class ClientPlanTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create()->refresh());
    }

    public function test_plan_starts_from_a_snapshot_and_only_one_exists_per_client_and_month(): void
    {
        $client = Client::factory()->create([
            'profile' => ['offer_primary' => 'Consultas', 'audience' => 'Famílias', 'value_proposition' => 'Atendimento acessível'],
            'review' => ['objective' => 'Aumentar agendamentos'],
        ]);

        $this->postJson("/api/clients/{$client->id}/plans", ['period' => '2026-10'])
            ->assertCreated()
            ->assertJsonPath('objective', 'Aumentar agendamentos')
            ->assertJsonPath('priority_offer', 'Consultas')
            ->assertJsonPath('context_snapshot.client_version', 1)
            ->assertJsonPath('period_month', '2026-10-01');

        $client->update(['profile' => ['offer_primary' => 'Outra oferta']]);
        $this->getJson("/api/clients/{$client->id}/plans")
            ->assertOk()
            ->assertJsonPath('0.context_snapshot.offer', 'Consultas');
        $this->postJson("/api/clients/{$client->id}/plans", ['period' => '2026-10'])->assertConflict();
        $this->postJson("/api/clients/{$client->id}/plans", ['period' => '2026-13'])->assertUnprocessable();
    }

    public function test_plan_and_deliverables_are_saved_atomically_with_version_check(): void
    {
        $client = Client::factory()->create();
        $plan = ClientPlan::factory()->create(['client_id' => $client->id]);
        $itemId = (string) Str::uuid();
        $data = [
            'version' => 1,
            'status' => 'active',
            'objective' => 'Gerar pedidos de orçamento',
            'success_measure' => 'Pedidos recebidos',
            'priority_offer' => 'Serviço principal',
            'audience' => 'Empresas locais',
            'key_message' => 'Atendimento rápido',
            'channels' => 'Instagram',
            'items' => [[
                'id' => $itemId,
                'title' => 'Reel de apresentação',
                'purpose' => 'Mostrar o serviço',
                'channel' => 'Instagram',
                'format' => 'Reel',
                'owner' => 'Equipe de conteúdo',
                'due_date' => '2026-10-08',
                'status' => 'in_progress',
                'asset_url' => 'https://example.com/arte',
                'feedback' => '',
            ]],
        ];

        $this->putJson("/api/clients/{$client->id}/plans/{$plan->id}", $data)
            ->assertOk()
            ->assertJsonPath('version', 2)
            ->assertJsonPath('items.0.id', $itemId)
            ->assertJsonPath('items.0.status', 'in_progress');
        $this->putJson("/api/clients/{$client->id}/plans/{$plan->id}", $data)->assertConflict();
        $this->assertCount(1, $plan->fresh()->items);

        $data['version'] = 2;
        $data['items'][0]['asset_url'] = 'javascript:alert(1)';
        $this->putJson("/api/clients/{$client->id}/plans/{$plan->id}", $data)->assertUnprocessable();
        $this->assertSame(2, $plan->fresh()->version);
    }

    public function test_a_new_client_can_start_a_plan_without_context_or_deliverables(): void
    {
        $client = Client::factory()->create(['profile' => null, 'review' => null]);

        $created = $this->postJson("/api/clients/{$client->id}/plans", ['period' => '2026-11'])
            ->assertCreated()
            ->assertJsonPath('items', [])
            ->json();

        $this->putJson("/api/clients/{$client->id}/plans/{$created['id']}", [
            'version' => 1, 'status' => 'draft', 'objective' => 'Definir uma primeira direção', 'items' => [],
        ])->assertOk()->assertJsonPath('version', 2);
    }

    public function test_plans_cannot_be_accessed_through_a_different_or_deleted_client(): void
    {
        $client = Client::factory()->create();
        $other = Client::factory()->create();
        $plan = ClientPlan::factory()->create(['client_id' => $client->id]);

        $this->putJson("/api/clients/{$other->id}/plans/{$plan->id}", [
            'version' => 1, 'status' => 'draft', 'objective' => 'Objetivo', 'items' => [],
        ])->assertNotFound();
        $client->delete();
        $this->getJson("/api/clients/{$client->id}/plans")->assertNotFound();

        $this->app['auth']->logout();
        $this->getJson("/api/clients/{$other->id}/plans")->assertUnauthorized();
    }
}
