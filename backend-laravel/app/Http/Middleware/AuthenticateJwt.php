<?php

namespace App\Http\Middleware;

use App\Services\JwtTokenService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use UnexpectedValueException;

class AuthenticateJwt
{
    public function __construct(private readonly JwtTokenService $tokens) {}

    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();
        if (!$token) {
            return response()->json(['message' => 'A bearer token is required.'], 401);
        }

        try {
            $user = $this->tokens->authenticate($token);
        } catch (UnexpectedValueException $exception) {
            return response()->json(['message' => 'The bearer token is invalid or expired.'], 401);
        }

        $request->setUserResolver(fn () => $user);

        return $next($request);
    }
}
