<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class ClientOnboardingTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create()->refresh());
    }

    public function test_context_review_and_confirmation_are_persisted_in_postgres(): void
    {
        $this->assertSame('pgsql', DB::connection()->getDriverName());
        $id = (string) Str::uuid();
        $data = ['name' => 'Empresa de teste', 'notes' => 'Conversa original', 'website' => '', 'version' => 0, 'status' => 'review', 'review' => []];
        $this->putJson("/api/clients/$id", $data)->assertOk()->assertJsonPath('version', 1)->assertJsonPath('status', 'review');
        $data['version'] = 1;
        $data['status'] = 'confirmed';
        $this->putJson("/api/clients/$id", $data)->assertUnprocessable();
        $data['review'] = ['business' => 'Serviços', 'offer' => 'Oferta', 'audience' => 'Público', 'objective' => 'Objetivo', 'next_action' => 'Confirmar a oferta com o cliente'];
        $this->putJson("/api/clients/$id", $data)->assertOk()->assertJsonPath('version', 2)->assertJsonPath('status', 'confirmed');
        $this->getJson('/api/clients')->assertOk()->assertJsonFragment(['id' => $id, 'notes' => 'Conversa original']);
        $this->assertSame('Objetivo', Client::findOrFail($id)->review['objective']);
        $this->assertSame('Confirmar a oferta com o cliente', Client::findOrFail($id)->review['next_action']);
    }

    public function test_import_is_idempotent_and_never_overwrites_database_context(): void
    {
        $id = (string) Str::uuid();
        $data = ['id' => $id, 'name' => 'Importação de teste', 'website' => '', 'notes' => 'Original'];
        $this->postJson('/api/clients/import', $data)->assertCreated()->assertJsonPath('version', 1);
        $data['notes'] = 'Cópia antiga';
        $this->postJson('/api/clients/import', $data)->assertOk()->assertJsonPath('notes', 'Original');
        $this->assertSame(1, Client::whereKey($id)->count());
    }

    public function test_stale_edits_are_rejected(): void
    {
        $client = Client::factory()->create();
        $data = ['name' => 'Alterado', 'website' => '', 'notes' => '', 'status' => 'draft', 'version' => 0];
        $this->putJson("/api/clients/$client->id", $data)->assertConflict();
        $this->assertSame($client->name, $client->fresh()->name);
    }

    public function test_unauthorized_requests_and_invalid_urls_are_rejected(): void
    {
        $id = (string) Str::uuid();
        $this->putJson("/api/clients/$id", ['name' => 'Teste', 'website' => 'javascript:alert(1)', 'status' => 'draft', 'version' => 0])->assertUnprocessable();
        $this->app['auth']->logout();
        $this->getJson('/api/clients')->assertUnauthorized();
    }

    public function test_structured_client_profile_is_saved_without_being_lost_when_context_changes(): void
    {
        $id = (string) Str::uuid();
        $profile = [
            'niche' => 'Saúde',
            'subniche' => 'Clínicas',
            'instagram' => '@empresa',
            'positioning' => 'Atendimento humano',
            'differentiator' => 'Atendimento no mesmo dia',
            'audience' => 'Famílias',
            'audience_needs' => 'Atendimento perto de casa',
            'voice' => ['Educativo', 'Informal'],
            'language_example' => 'A gente explica cada etapa.',
            'products' => 'Consultas',
            'offer_primary' => 'Consulta pediátrica',
            'value_proposition' => 'Agendamento simples',
            'sales_arguments' => 'Equipe especializada',
            'objections' => 'Preço',
            'content_pillars' => 'Educação, bastidores',
            'brand_color' => '#7546B7',
        ];
        $data = ['name' => 'Empresa de teste', 'website' => '', 'notes' => '', 'version' => 0, 'status' => 'draft', 'review' => [], 'profile' => $profile];

        $this->putJson("/api/clients/$id", $data)->assertOk()->assertJsonPath('profile.niche', 'Saúde')->assertJsonPath('profile.offer_primary', 'Consulta pediátrica')->assertJsonPath('profile.audience_needs', 'Atendimento perto de casa')->assertJsonPath('profile.differentiator', 'Atendimento no mesmo dia')->assertJsonPath('profile.language_example', 'A gente explica cada etapa.');
        $this->assertEquals($profile, Client::findOrFail($id)->profile);

        unset($data['profile']);
        $data['version'] = 1;
        $data['notes'] = 'Conversa com o cliente';
        $this->putJson("/api/clients/$id", $data)->assertOk()->assertJsonPath('profile.brand_color', '#7546B7');

        $data['version'] = 2;
        $data['profile'] = ['voice' => ['Formal', 'Informal', 'Técnico']];
        $this->putJson("/api/clients/$id", $data)->assertUnprocessable();
    }

    public function test_logo_upload_is_private_and_updates_client_version(): void
    {
        Storage::fake('local');
        $client = Client::factory()->create();

        $this->postJson("/api/clients/{$client->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png')])
            ->assertOk()
            ->assertJsonPath('version', 2);

        $path = $client->fresh()->logo_path;
        Storage::disk('local')->assertExists($path);
        $this->get("/api/clients/{$client->id}/logo")->assertOk()->assertHeader('Cache-Control', 'no-store, private');

        $this->app['auth']->logout();
        $this->get("/api/clients/{$client->id}/logo")->assertUnauthorized();
    }

    public function test_logo_upload_accepts_ten_megabytes_and_rejects_larger_files(): void
    {
        Storage::fake('local');
        $client = Client::factory()->create();

        $this->postJson("/api/clients/{$client->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png')->size(10240)])
            ->assertOk();

        $this->postJson("/api/clients/{$client->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png')->size(10241)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('logo');
    }

    public function test_logo_can_be_removed_without_deleting_the_client(): void
    {
        Storage::fake('local');
        $client = Client::factory()->create();

        $this->postJson("/api/clients/{$client->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png')])
            ->assertOk();
        $path = $client->fresh()->logo_path;

        $this->deleteJson("/api/clients/{$client->id}/logo", ['version' => 2])
            ->assertOk()
            ->assertJsonPath('logo_path', null)
            ->assertJsonPath('version', 3);

        Storage::disk('local')->assertMissing($path);
        $this->get("/api/clients/{$client->id}/logo")->assertNotFound();
        $this->assertNotNull($client->fresh());
        $this->deleteJson("/api/clients/{$client->id}/logo", ['version' => 2])->assertConflict();
    }
}
