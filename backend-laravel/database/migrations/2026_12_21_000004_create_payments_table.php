<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
            $table->unsignedBigInteger('amount');
            $table->string('phone_number', 24);
            $table->string('provider', 32)->default('MTN_MOMO_SANDBOX');
            $table->string('status', 32)->default('REQUESTING');
            $table->uuid('reference_id')->unique();
            $table->uuid('idempotency_key')->unique();
            $table->string('provider_transaction_id', 100)->nullable();
            $table->string('failure_reason', 500)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
