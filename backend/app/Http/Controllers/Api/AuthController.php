<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function csrf(): JsonResponse
    {
        return response()->json(['ready' => true]);
    }

    public function register(Request $request): JsonResponse
    {
        // Public registration is safe only in the local development preview.
        // Decide an admission policy before making this endpoint available online.
        abort_unless(app()->environment(['local', 'testing']), 503, 'Cadastro indisponível neste ambiente.');

        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(12)],
        ], [
            'email.unique' => 'Este e-mail já está cadastrado.',
        ]);

        $user = User::create($data)->refresh();

        return response()->json(['user' => $this->publicUser($user)], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt([...$credentials, 'is_active' => true])) {
            return response()->json(['message' => 'E-mail ou senha incorretos.'], 422);
        }

        $request->session()->regenerate();
        $user = $request->user();
        $user->forceFill(['last_login_at' => now()])->save();

        return response()->json(['user' => $this->publicUser($user)]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $this->publicUser($request->user())]);
    }

    public function updateTheme(Request $request): JsonResponse
    {
        $data = $request->validate([
            'theme' => ['required', Rule::in(['dark', 'light'])],
        ]);

        $user = $request->user();
        $user->forceFill(['theme' => $data['theme']])->save();

        return response()->json(['user' => $this->publicUser($user)]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['ok' => true]);
    }

    private function publicUser(User $user): array
    {
        return $user->only(['id', 'name', 'email', 'role', 'theme']);
    }
}
