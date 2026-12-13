<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UserAccessSchemaTest extends TestCase
{
    use DatabaseTransactions;

    public function test_new_users_have_the_minimum_access_management_fields(): void
    {
        $user = User::factory()->create([
            'password' => 'senha-de-teste',
        ])->refresh();

        $this->assertSame(User::ROLE_OPERATOR, $user->role);
        $this->assertTrue($user->is_active);
        $this->assertNull($user->last_login_at);
        $this->assertTrue(Hash::check('senha-de-teste', $user->password));
    }

    public function test_an_administrator_can_be_designated_and_an_account_disabled(): void
    {
        $user = User::factory()->create();

        $user->forceFill([
            'role' => User::ROLE_ADMIN,
            'is_active' => false,
            'last_login_at' => now(),
        ])->save();

        $user->refresh();
        $this->assertSame(User::ROLE_ADMIN, $user->role);
        $this->assertFalse($user->is_active);
        $this->assertNotNull($user->last_login_at);
    }
}
