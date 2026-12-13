<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class ClientDeletionTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create()->refresh());
    }

    public function test_client_is_hidden_but_recoverable_and_cannot_be_reimported(): void
    {
        $client = Client::factory()->create();

        $this->deleteJson("/api/clients/{$client->id}", ['version' => $client->version])
            ->assertOk()
            ->assertJsonPath('deleted', true);
        $this->assertSoftDeleted($client);
        $this->getJson('/api/clients')->assertDontSee($client->id);
        $this->postJson('/api/clients/import', [
            'id' => $client->id,
            'name' => $client->name,
            'website' => $client->website,
            'notes' => $client->notes,
        ])->assertOk()->assertJsonPath('deleted', true);
        $this->assertSame(1, Client::withTrashed()->whereKey($client->id)->count());
    }

    public function test_stale_or_missing_client_cannot_be_deleted(): void
    {
        $client = Client::factory()->create();

        $this->deleteJson("/api/clients/{$client->id}", ['version' => $client->version - 1])->assertConflict();
        $this->assertNotSoftDeleted($client);
        $this->deleteJson('/api/clients/00000000-0000-4000-8000-000000000000', ['version' => 1])->assertNotFound();
        $this->app['auth']->logout();
        $this->deleteJson("/api/clients/{$client->id}", ['version' => $client->version])->assertUnauthorized();
    }
}
