<?php

namespace Tests\Feature;

use App\Services\MomoTokenCache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Redis;
use Mockery;
use Tests\TestCase;

class MomoTokenCacheTest extends TestCase
{
    public function test_redis_url_is_used_for_momo_token_cache(): void
    {
        config([
            'services.upstash.rest_url' => null,
            'services.upstash.rest_token' => null,
            'database.redis.default.url' => 'redis://default:example@redis.example.test:6379',
        ]);

        $connection = Mockery::mock();
        $connection->shouldReceive('get')->once()->with('bads:cameroon:momo:test')->andReturn('sandbox-token');
        $connection->shouldReceive('setex')->once()->with('bads:cameroon:momo:test', 120, 'sandbox-token')->andReturn('OK');
        Redis::shouldReceive('connection')->twice()->with('default')->andReturn($connection);

        $cache = app(MomoTokenCache::class);

        $this->assertTrue($cache->isConfigured());
        $this->assertSame('sandbox-token', $cache->get('bads:cameroon:momo:test'));
        $cache->set('bads:cameroon:momo:test', 'sandbox-token', 120);
    }

    public function test_production_prefers_configured_redis_even_if_upstash_values_are_present(): void
    {
        config([
            'app.env' => 'production',
            'services.upstash.rest_url' => 'https://cache.example.test',
            'services.upstash.rest_token' => 'test-only-token',
            'database.redis.default.url' => 'redis://default:example@redis.example.test:6379',
        ]);
        Http::preventStrayRequests();

        $connection = Mockery::mock();
        $connection->shouldReceive('get')->once()->with('bads:cameroon:momo:test')->andReturn(null);
        Redis::shouldReceive('connection')->once()->with('default')->andReturn($connection);

        $this->assertNull(app(MomoTokenCache::class)->get('bads:cameroon:momo:test'));
    }
}
