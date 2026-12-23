<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\JwtTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function register(Request $request, JwtTokenService $tokens): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:254', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:100'],
            'role' => ['nullable', Rule::in(['ADVERTISER', 'VIEWER'])],
        ]);
        $email = strtolower(trim($validated['email']));

        $user = User::query()->create([
            'name' => trim($validated['name']),
            'email' => $email,
            'password' => Hash::make($validated['password']),
            'role' => strtolower($validated['role'] ?? 'ADVERTISER'),
        ]);

        return response()->json($this->authResponse($user, $tokens), 201);
    }

    public function login(Request $request, JwtTokenService $tokens): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:254'],
            'password' => ['required', 'string', 'max:100'],
        ]);
        $user = User::query()->where('email', strtolower(trim($validated['email'])))->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            return response()->json(['message' => 'Email or password is incorrect.'], 401);
        }

        return response()->json($this->authResponse($user, $tokens));
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => strtoupper($user->role),
        ]);
    }

    private function authResponse(User $user, JwtTokenService $tokens): array
    {
        return [
            'access_token' => $tokens->issue($user),
            'token_type' => 'Bearer',
            'email' => $user->email,
            'role' => strtoupper($user->role),
        ];
    }
}
