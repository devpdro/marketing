<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ClientController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Client::orderByDesc('updated_at')->get());
    }

    private function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:160'],
            'website' => ['nullable', 'url:http,https', 'max:2048'],
            'notes' => ['nullable', 'string', 'max:100000'],
        ];
    }

    public function import(Request $request): JsonResponse
    {
        $data = $request->validate([...$this->rules(), 'id' => ['required', 'uuid']]);
        $data['website'] = $data['website'] ?? '';
        $data['notes'] = $data['notes'] ?? '';
        $client = Client::withTrashed()->firstOrCreate(['id' => $data['id']], $data);
        if ($client->trashed()) {
            return response()->json(['id' => $data['id'], 'deleted' => true]);
        }

        $created = $client->wasRecentlyCreated;

        return response()->json($client->refresh(), $created ? 201 : 200);
    }

    public function save(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            ...$this->rules(),
            'version' => ['required', 'integer', 'min:0'],
            'status' => ['required', Rule::in(['draft', 'review', 'confirmed'])],
            'review' => ['nullable', 'array:business,offer,audience,objective,next_action,tone,restrictions,pending'],
            'review.*' => ['nullable', 'string', 'max:10000'],
            'profile' => ['nullable', 'array:niche,subniche,instagram,positioning,differentiator,audience,audience_needs,voice,language_example,products,offer_primary,value_proposition,sales_arguments,objections,content_pillars,brand_color'],
            'profile.niche' => ['nullable', 'string', 'max:160'],
            'profile.subniche' => ['nullable', 'string', 'max:160'],
            'profile.instagram' => ['nullable', 'string', 'max:160'],
            'profile.positioning' => ['nullable', 'string', 'max:10000'],
            'profile.differentiator' => ['nullable', 'string', 'max:500'],
            'profile.audience' => ['nullable', 'string', 'max:10000'],
            'profile.audience_needs' => ['nullable', 'string', 'max:10000'],
            'profile.voice' => ['nullable', 'array', 'max:2'],
            'profile.voice.*' => ['string', Rule::in(['Formal', 'Informal', 'Técnico', 'Casual', 'Inspirador', 'Educativo', 'Humorístico', 'Corporativo'])],
            'profile.language_example' => ['nullable', 'string', 'max:1000'],
            'profile.products' => ['nullable', 'string', 'max:10000'],
            'profile.offer_primary' => ['nullable', 'string', 'max:500'],
            'profile.value_proposition' => ['nullable', 'string', 'max:10000'],
            'profile.sales_arguments' => ['nullable', 'string', 'max:10000'],
            'profile.objections' => ['nullable', 'string', 'max:10000'],
            'profile.content_pillars' => ['nullable', 'string', 'max:10000'],
            'profile.brand_color' => ['nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ]);

        if ($data['status'] === 'confirmed') {
            $request->validate([
                'review.business' => ['required', 'string'],
                'review.offer' => ['required', 'string'],
                'review.audience' => ['required', 'string'],
                'review.objective' => ['required', 'string'],
            ]);
        }

        if (is_array($data['profile'] ?? null)) {
            foreach (['niche', 'subniche', 'instagram', 'positioning', 'differentiator', 'audience', 'audience_needs', 'language_example', 'products', 'offer_primary', 'value_proposition', 'sales_arguments', 'objections', 'content_pillars', 'brand_color'] as $field) {
                $data['profile'][$field] = $data['profile'][$field] ?? '';
            }
            $data['profile']['voice'] = $data['profile']['voice'] ?? [];
        }

        return DB::transaction(function () use ($data, $id): JsonResponse {
            DB::select('SELECT pg_advisory_xact_lock(hashtext(?))', [$id]);
            $client = Client::find($id);
            abort_if(($client?->version ?? 0) !== $data['version'], 409, 'Este cliente mudou em outra aba. Copie suas alterações e recarregue antes de salvar.');
            $client ??= new Client(['id' => $id]);
            $client->fill([
                ...$data,
                'website' => $data['website'] ?? '',
                'notes' => $data['notes'] ?? '',
                'review' => array_map(fn (?string $value): string => $value ?? '', $data['review'] ?? []),
                'version' => $data['version'] + 1,
            ]);
            $client->save();

            return response()->json($client);
        });
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['version' => ['required', 'integer', 'min:0']]);

        return DB::transaction(function () use ($data, $id): JsonResponse {
            $client = Client::whereKey($id)->lockForUpdate()->firstOrFail();
            abort_if($client->version !== $data['version'], 409, 'Este cliente mudou em outra aba. Atualize a página antes de excluí-lo.');
            $client->delete();

            return response()->json(['id' => $id, 'deleted' => true]);
        });
    }

    public function uploadLogo(Request $request, string $id): JsonResponse
    {
        $request->validate(['logo' => ['required', 'file', 'image', 'mimes:png,jpg,jpeg,webp', 'max:10240']]);
        Client::findOrFail($id);

        $path = $request->file('logo')->store("client-logos/{$id}", 'local');
        abort_if($path === false, 500, 'Não foi possível salvar a logo.');

        try {
            $previousPath = DB::transaction(function () use ($id, $path): ?string {
                $client = Client::whereKey($id)->lockForUpdate()->firstOrFail();
                $previousPath = $client->logo_path;
                $client->logo_path = $path;
                $client->version++;
                $client->save();

                return $previousPath;
            });
        } catch (\Throwable $error) {
            Storage::disk('local')->delete($path);
            throw $error;
        }

        if ($previousPath) {
            Storage::disk('local')->delete($previousPath);
        }

        return response()->json(Client::findOrFail($id));
    }

    public function deleteLogo(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['version' => ['required', 'integer', 'min:0']]);

        $previousPath = DB::transaction(function () use ($data, $id): ?string {
            $client = Client::whereKey($id)->lockForUpdate()->firstOrFail();
            abort_if($client->version !== $data['version'], 409, 'Este cliente mudou em outra aba. Atualize a página antes de remover a logo.');

            if (! $client->logo_path) {
                return null;
            }

            $previousPath = $client->logo_path;
            $client->logo_path = null;
            $client->version++;
            $client->save();

            return $previousPath;
        });

        if ($previousPath) {
            Storage::disk('local')->delete($previousPath);
        }

        return response()->json(Client::findOrFail($id));
    }

    public function logo(string $id): StreamedResponse
    {
        $client = Client::findOrFail($id);
        abort_if(! $client->logo_path || ! Storage::disk('local')->exists($client->logo_path), 404);

        return Storage::disk('local')->response($client->logo_path, null, ['Cache-Control' => 'private, no-store']);
    }
}
