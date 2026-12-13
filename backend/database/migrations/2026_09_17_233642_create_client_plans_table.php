<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('client_plans', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('client_id')->constrained('clients')->cascadeOnDelete();
            $table->date('period_month');
            $table->string('status', 16)->default('draft');
            $table->text('objective')->default('');
            $table->text('success_measure')->default('');
            $table->text('priority_offer')->default('');
            $table->text('audience')->default('');
            $table->text('key_message')->default('');
            $table->text('channels')->default('');
            $table->jsonb('context_snapshot')->default('{}');
            $table->jsonb('items')->default('[]');
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();
            $table->unique(['client_id', 'period_month']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('client_plans');
    }
};
