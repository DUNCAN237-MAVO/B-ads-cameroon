<?php

namespace Tests\Feature;

use App\Services\MomoSandboxClient;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery;
use Tests\TestCase;

class AdvertiserCampaignPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_advertiser_can_create_a_campaign_and_confirm_a_sandbox_payment(): void
    {
        config(['services.jwt.secret' => str_repeat('test-secret-', 4)]);

        $this->postJson('/api/auth/register', [
            'name' => 'B-ADS Test Advertiser',
            'email' => 'advertiser@example.test',
            'password' => 'strong-test-password',
            'role' => 'ADVERTISER',
        ])->assertCreated();

        $login = $this->postJson('/api/auth/login', [
            'email' => 'advertiser@example.test',
            'password' => 'strong-test-password',
        ])->assertOk();

        $token = $login->json('access_token');

        $ad = $this->withToken($token)->postJson('/api/ads', [
            'shop_name' => 'Test Shop',
            'headline' => 'Test offer in Buea',
            'description' => 'A test campaign description.',
            'media_url' => null,
            'city' => 'Buea',
            'target' => 'All',
            'whatsapp' => '+237 677 123 456',
            'budget' => 5000,
        ])->assertCreated();

        $campaign = $this->withToken($token)->postJson('/api/campaigns', [
            'name' => 'Test campaign',
            'ad_id' => $ad->json('id'),
            'budget' => 5000,
        ])->assertCreated();

        $momo = Mockery::mock(MomoSandboxClient::class);
        $momo->shouldReceive('assertConfigured')->once();
        $momo->shouldReceive('requestToPay')->once();
        $momo->shouldReceive('transactionStatus')->once()->andReturn('SUCCESSFUL');
        $this->app->instance(MomoSandboxClient::class, $momo);

        $payment = $this->withToken($token)->postJson('/api/payments/momo', [
            'campaign_id' => $campaign->json('id'),
            'amount' => 5000,
            'phone_number' => '+237 677 123 456',
            'idempotency_key' => '11111111-1111-4111-8111-111111111111',
        ])->assertStatus(202);

        $this->withToken($token)
            ->getJson('/api/payments/'.$payment->json('id').'/status')
            ->assertOk()
            ->assertJsonPath('status', 'PAID')
            ->assertJsonPath('currency', 'FCFA');
    }

    public function test_frontend_origin_is_allowed_for_api_preflight_requests(): void
    {
        $response = $this->call('OPTIONS', '/api/auth/login', [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:3000',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'content-type,authorization',
        ]);

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');
    }
}
