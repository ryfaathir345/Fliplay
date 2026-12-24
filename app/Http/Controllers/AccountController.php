<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class AccountController extends Controller
{
    private function profile(User $user): array
    {
        return $user->only(['id', 'name', 'email', 'role']);
    }

    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|max:72',
        ]);
        // Never accept a role from public registration.
        $user = User::create($data);
        $user->refresh();
        return response()->json(['message' => 'Akun berhasil dibuat.', 'user' => $this->profile($user)], 201);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);
        $token = auth('api')->attempt($credentials);
        if (!$token) {
            return response()->json(['message' => 'Email atau kata sandi salah.'], 401);
        }
        return response()->json(['token' => $token, 'user' => $this->profile(auth('api')->user())]);
    }

    public function me(Request $request)
    {
        return response()->json(['user' => $this->profile($request->user('api'))]);
    }

    public function logout()
    {
        auth('api')->logout();
        return response()->json(['message' => 'Sesi berhasil diakhiri.']);
    }
}
