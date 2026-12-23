<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Redis;
use InvalidArgumentException;
use RedisException;
use UnexpectedValueException;

class MomoTokenCache
{
    public function isConfigured(): bool
    {
        return $this->usesUpstash() || $this->usesConfiguredRedis();
    }

    public function get(string $key): ?string
    {
        if ($this->usesUpstash()) {
            $result = $this->upstashCommand(['GET', $key]);
            if ($result === null) return null;
            if (!is_string($result)) throw new UnexpectedValueException('Upstash returned a non-string cache value.');

            return $result;
        }

        if (!$this->usesConfiguredRedis()) {
            throw new MomoTokenCacheException('Redis token cache is not configured.');
        }

        try {
            $value = Redis::connection('default')->get($key);
        } catch (RedisException | InvalidArgumentException $exception) {
            throw new MomoTokenCacheException('Configured Redis request failed.', 0, $exception);
        }

        if ($value === null || $value === false) return null;
        if (!is_string($value)) throw new UnexpectedValueException('Redis returned a non-string cache value.');

        return $value;
    }

    public function set(string $key, string $value, int $ttlSeconds): void
    {
        $ttl = max(1, $ttlSeconds);
        if ($this->usesUpstash()) {
            $this->upstashCommand(['SET', $key, $value, 'EX', $ttl]);
            return;
        }

        if (!$this->usesConfiguredRedis()) {
            throw new MomoTokenCacheException('Redis token cache is not configured.');
        }

        try {
            Redis::connection('default')->setex($key, $ttl, $value);
        } catch (RedisException | InvalidArgumentException $exception) {
            throw new MomoTokenCacheException('Configured Redis request failed.', 0, $exception);
        }
    }

    private function upstashConfigured(): bool
    {
        return is_string(config('services.upstash.rest_url'))
            && str_starts_with((string) config('services.upstash.rest_url'), 'https://')
            && is_string(config('services.upstash.rest_token'))
            && config('services.upstash.rest_token') !== '';
    }

    private function usesUpstash(): bool
    {
        return $this->upstashConfigured() && !$this->usesConfiguredRedis();
    }

    private function usesConfiguredRedis(): bool
    {
        return $this->redisUrlConfigured()
            && (!$this->upstashConfigured() || config('app.env') === 'production');
    }

    private function redisUrlConfigured(): bool
    {
        $url = config('database.redis.default.url');

        return is_string($url) && preg_match('#^rediss?://#i', $url) === 1;
    }

    private function upstashCommand(array $command): mixed
    {
        try {
            $response = Http::acceptJson()
                ->withToken((string) config('services.upstash.rest_token'))
                ->timeout(5)
                ->post(rtrim((string) config('services.upstash.rest_url'), '/'), $command);
            $response->throw();
        } catch (ConnectionException | RequestException $exception) {
            throw new MomoTokenCacheException('Upstash Redis REST request failed.', 0, $exception);
        }

        $payload = $response->json();
        if (!is_array($payload) || !array_key_exists('result', $payload)) {
            throw new MomoTokenCacheException('Upstash returned an invalid REST response.');
        }

        return $payload['result'];
    }
}
