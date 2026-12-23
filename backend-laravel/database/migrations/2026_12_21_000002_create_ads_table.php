<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('shop_name', 100);
            $table->string('headline', 140);
            $table->text('description');
            $table->text('media_url')->nullable();
            $table->string('city', 40);
            $table->string('target', 20)->default('All');
            $table->string('whatsapp', 24);
            $table->unsignedBigInteger('budget');
            $table->unsignedBigInteger('spent')->default(0);
            $table->unsignedBigInteger('views')->default(0);
            $table->unsignedBigInteger('clicks')->default(0);
            $table->unsignedBigInteger('whatsapp_clicks')->default(0);
            $table->string('status', 20)->default('PENDING');
            $table->string('rejection_reason', 500)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ads');
    }
};
