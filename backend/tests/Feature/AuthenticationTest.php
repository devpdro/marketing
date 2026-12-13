<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_registration_from_the_screen_creates_an_operator_who_must_log_in(): void
    {
        $email = Str::uuid().'@example.test';
        $this->postJson('/api/auth/register', [
            'name' => 'Operadora',
            'email' => strtoupper($email),
            'password' => 'senha-forte-123',
        ])->assertCreated()->assertJsonPath('user.email', $email)->assertJsonPath('user.role', User::ROLE_OPERATOR)->assertJsonMissingPath('user.password');

        $user = User::where('email', $email)->firstOrFail();
        $this->assertTrue(Hash::check('senha-forte-123', $user->password));
        $this->assertNull($user->last_login_at);
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/clients')->assertUnauthorized();

        $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => 'senha-forte-123',
        ])->assertOk()->assertJsonPath('user.id', $user->id);
        $this->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.id', $user->id);
        $this->getJson('/api/clients')->assertOk();
    }

    public function test_login_logout_and_protected_client_access(): void
    {
        $user = User::factory()->create(['password' => 'senha-forte-123']);
        $this->getJson('/api/clients')->assertUnauthorized();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'errada'])->assertUnprocessable();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'senha-forte-123'])->assertOk();
        $this->assertNotNull($user->fresh()->last_login_at);
        $this->getJson('/api/clients')->assertOk();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->getJson('/api/clients')->assertUnauthorized();
    }

    public function test_registration_rejects_an_existing_email_with_a_clear_message(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/auth/register', [
            'name' => 'Outra pessoa',
            'email' => strtoupper($user->email),
            'password' => 'senha-forte-123',
        ])->assertUnprocessable()->assertJsonPath('errors.email.0', 'Este e-mail já está cadastrado.');

        $this->assertSame(1, User::where('email', $user->email)->count());
    }

    public function test_disabled_account_cannot_log_in_or_continue_using_clients(): void
    {
        $user = User::factory()->create(['password' => 'senha-forte-123']);
        $this->actingAs($user);
        $user->forceFill(['is_active' => false])->save();

        $this->getJson('/api/clients')->assertForbidden();
        $this->app['auth']->logout();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'senha-forte-123'])->assertUnprocessable();
    }

    public function test_theme_is_saved_on_the_user_and_survives_logout(): void
    {
        $user = User::factory()->create(['password' => 'senha-forte-123']);

        $this->patchJson('/api/auth/theme', ['theme' => 'light'])->assertUnauthorized();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'senha-forte-123'])->assertOk();
        $this->patchJson('/api/auth/theme', ['theme' => 'blue'])->assertUnprocessable();
        $this->patchJson('/api/auth/theme', ['theme' => 'light'])->assertOk()->assertJsonPath('user.theme', 'light');
        $this->assertSame('light', $user->fresh()->theme);

        $this->postJson('/api/auth/logout')->assertOk();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'senha-forte-123'])->assertOk()->assertJsonPath('user.theme', 'light');
        $this->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.theme', 'light');

        $this->patchJson('/api/auth/theme', ['theme' => 'dark'])->assertOk()->assertJsonPath('user.theme', 'dark');
        $this->assertSame('dark', $user->fresh()->theme);
    }
}
