<?php

namespace App\Services;

use App\Models\User;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use RuntimeException;
use UnexpectedValueException;

class JwtTokenService
{
    private const ISSUER = 'bads-cameroon';
    private const AUDIENCE = 'bads-cameroon-api';

    public function issue(User $user): string
    {
        $now = time();
        $ttl = max(60, (int) config('services.jwt.ttl', 86400));

        return JWT::encode([
            'iss' => self::ISSUER,
            'aud' => self::AUDIENCE,
            'sub' => $user->email,
            'role' => strtoupper($user->role),
            'iat' => $now,
            'exp' => $now + $ttl,
        ], $this->secret(), 'HS256');
    }

    public function authenticate(string $token): User
    {
        $claims = JWT::decode($token, new Key($this->secret(), 'HS256'));

        if (($claims->iss ?? null) !== self::ISSUER || ($claims->aud ?? null) !== self::AUDIENCE) {
            throw new UnexpectedValueException('Invalid token audience.');
        }

        $email = $claims->sub ?? null;
        if (!is_string($email) || $email === '') {
            throw new UnexpectedValueException('Invalid token subject.');
        }

        $user = User::query()->where('email', strtolower($email))->first();
        if (!$user) {
            throw new UnexpectedValueException('Token user no longer exists.');
        }

        return $user;
    }

    private function secret(): string
    {
        $secret = config('services.jwt.secret');
        if (!is_string($secret) || strlen($secret) < 32) {
            throw new RuntimeException('JWT_SECRET must be configured with at least 32 characters.');
        }

        return $secret;
    }
}
