<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientPlan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ClientPlanController extends Controller
{
    public function index(string $id): JsonResponse
    {
        Client::findOrFail($id);

        return response()->json(ClientPlan::where('client_id', $id)->orderByDesc('period_month')->get());
    }

    public function store(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['period' => ['required', 'date_format:Y-m']]);
        $client = Client::findOrFail($id);
        $month = $data['period'].'-01';

        return DB::transaction(function () use ($client, $month): JsonResponse {
            DB::select('SELECT pg_advisory_xact_lock(hashtext(?))', [$client->id]);
            abort_if(ClientPlan::where('client_id', $client->id)->where('period_month', $month)->exists(), 409, 'Já existe um plano para esse mês.');

            $profile = $client->profile ?? [];
            $review = $client->review ?? [];
            $snapshot = [
                'client_version' => $client->version,
                'offer' => ($profile['offer_primary'] ?? '') ?: ($review['offer'] ?? ''),
                'audience' => ($profile['audience'] ?? '') ?: ($review['audience'] ?? ''),
                'objective' => $review['objective'] ?? '',
                'positioning' => $profile['positioning'] ?? '',
                'value_proposition' => $profile['value_proposition'] ?? '',
                'content_pillars' => $profile['content_pillars'] ?? '',
            ];

            $plan = ClientPlan::create([
                'id' => (string) Str::uuid(),
                'client_id' => $client->id,
                'period_month' => $month,
                'objective' => $snapshot['objective'],
                'priority_offer' => $snapshot['offer'],
                'audience' => $snapshot['audience'],
                'key_message' => $snapshot['value_proposition'] ?: $snapshot['positioning'],
                'context_snapshot' => $snapshot,
                'items' => [],
            ]);

            return response()->json($plan, 201);
        });
    }

    public function update(Request $request, string $id, string $planId): JsonResponse
    {
        Client::findOrFail($id);
        $data = $request->validate([
            'version' => ['required', 'integer', 'min:1'],
            'status' => ['required', Rule::in(['draft', 'active', 'closed'])],
            'objective' => ['required', 'string', 'max:10000'],
            'success_measure' => ['nullable', 'string', 'max:2000'],
            'priority_offer' => ['nullable', 'string', 'max:2000'],
            'audience' => ['nullable', 'string', 'max:2000'],
            'key_message' => ['nullable', 'string', 'max:2000'],
            'channels' => ['nullable', 'string', 'max:1000'],
            'items' => ['present', 'array', 'max:100'],
            'items.*.id' => ['required', 'uuid', 'distinct'],
            'items.*.title' => ['required', 'string', 'max:160'],
            'items.*.purpose' => ['nullable', 'string', 'max:1000'],
            'items.*.channel' => ['nullable', 'string', 'max:100'],
            'items.*.format' => ['nullable', 'string', 'max:100'],
            'items.*.owner' => ['nullable', 'string', 'max:160'],
            'items.*.due_date' => ['nullable', 'date_format:Y-m-d'],
            'items.*.status' => ['required', Rule::in(['planned', 'in_progress', 'awaiting_approval', 'done'])],
            'items.*.asset_url' => ['nullable', 'url:http,https', 'max:2048'],
            'items.*.feedback' => ['nullable', 'string', 'max:5000'],
        ]);

        return DB::transaction(function () use ($data, $id, $planId): JsonResponse {
            $plan = ClientPlan::where('client_id', $id)->whereKey($planId)->lockForUpdate()->firstOrFail();
            abort_if($plan->version !== $data['version'], 409, 'Este plano mudou em outra aba. Atualize a página antes de salvar.');

            $items = array_map(static fn (array $item): array => [
                'id' => $item['id'],
                'title' => trim($item['title']),
                'purpose' => trim($item['purpose'] ?? ''),
                'channel' => trim($item['channel'] ?? ''),
                'format' => trim($item['format'] ?? ''),
                'owner' => trim($item['owner'] ?? ''),
                'due_date' => $item['due_date'] ?? null,
                'status' => $item['status'],
                'asset_url' => trim($item['asset_url'] ?? ''),
                'feedback' => trim($item['feedback'] ?? ''),
            ], $data['items']);

            $plan->fill([
                'status' => $data['status'],
                'objective' => trim($data['objective']),
                'success_measure' => trim($data['success_measure'] ?? ''),
                'priority_offer' => trim($data['priority_offer'] ?? ''),
                'audience' => trim($data['audience'] ?? ''),
                'key_message' => trim($data['key_message'] ?? ''),
                'channels' => trim($data['channels'] ?? ''),
                'items' => $items,
                'version' => $plan->version + 1,
            ])->save();

            return response()->json($plan->refresh());
        });
    }
}
