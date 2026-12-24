<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_is_user_and_creator_access_is_forbidden(): void
    {
        $this->postJson('/api/auth/register', [
            'name'=>'Demo', 'email'=>'new@example.test', 'password'=>'SamplePass123', 'role'=>'creator',
        ])->assertCreated()->assertJsonPath('user.role','user');

        $token = $this->postJson('/api/auth/login', ['email'=>'new@example.test','password'=>'SamplePass123'])
            ->assertOk()->json('token');

        $this->withToken($token)->getJson('/api/creator/media')->assertForbidden();
    }

    public function test_creator_can_upload_edit_delete_and_logout(): void
    {
        Storage::fake('public');
        $user = User::factory()->create(['role'=>'creator','password'=>'DemoPass123']);
        $token = $this->postJson('/api/auth/login',['email'=>$user->email,'password'=>'DemoPass123'])->assertOk()->json('token');
        $this->withToken($token)->postJson('/api/creator/media',[])->assertUnprocessable()->assertJsonValidationErrors(['judul','tipe','tahun']);
        $image = UploadedFile::fake()->image('cover.png');
        $response = $this->withToken($token)->withHeader('Accept','application/json')->post('/api/creator/media',[
            'judul'=>'Demo Media','tipe'=>'Anime','tahun'=>2026,'file_path'=>$image
        ])->assertCreated();
        $id = $response->json('data.id');
        Storage::disk('public')->assertExists($response->json('data.file_path'));
        $this->getJson('/api/media/'.$id)->assertOk()->assertJsonPath('data.judul','Demo Media');
        $this->withToken($token)->post('/api/creator/media/'.$id, ['_method' => 'PATCH', 'judul' => 'Revised Media'])
            ->assertOk()->assertJsonPath('data.judul', 'Revised Media')->assertJsonPath('data.tipe', 'Anime');
        $this->withToken($token)->deleteJson('/api/creator/media/'.$id)->assertOk();
        $this->getJson('/api/media/'.$id)->assertNotFound();
        Storage::disk('public')->assertMissing($response->json('data.file_path'));
        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
        // Forget cached guard instance to model a subsequent HTTP request.
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_missing_token_is_unauthorized(): void
    {
        $this->getJson('/api/creator/media')->assertUnauthorized();
        $this->getJson('/api/favorites')->assertUnauthorized();
        $this->getJson('/api/favorites/ids')->assertUnauthorized();
    }

    public function test_user_can_add_list_filter_and_remove_favorites_isolated_per_user(): void
    {
        $anime = \App\Models\Media::create([
            'judul' => 'Orbit Senja',
            'tipe' => 'Anime',
            'tahun' => 2026,
            'genre' => 'Fiksi ilmiah',
            'rating' => 9.0,
        ]);
        $drama = \App\Models\Media::create([
            'judul' => 'Kopi Sebelum Hujan',
            'tipe' => 'Drama',
            'tahun' => 2026,
            'genre' => 'Romansa',
            'rating' => 8.9,
        ]);

        $userA = User::factory()->create(['role' => 'user', 'password' => 'UserPass123!']);
        $userB = User::factory()->create(['role' => 'user', 'password' => 'UserPass123!']);
        $tokenA = $this->postJson('/api/auth/login', ['email' => $userA->email, 'password' => 'UserPass123!'])->assertOk()->json('token');
        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();
        $tokenB = $this->postJson('/api/auth/login', ['email' => $userB->email, 'password' => 'UserPass123!'])->assertOk()->json('token');
        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();

        $this->withToken($tokenA)->postJson('/api/favorites/'.$anime->id)
            ->assertCreated()
            ->assertJsonPath('favorited', true);
        $this->withToken($tokenA)->postJson('/api/favorites/'.$drama->id)->assertCreated();
        $this->withToken($tokenA)->postJson('/api/favorites/'.$anime->id)->assertOk();

        $this->withToken($tokenA)->getJson('/api/favorites/ids')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->withToken($tokenA)->getJson('/api/favorites?tipe=Anime&search=Orbit')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.judul', 'Orbit Senja')
            ->assertJsonPath('data.0.favorited', true);

        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();
        $this->withToken($tokenB)->getJson('/api/favorites')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();
        $this->withToken($tokenA)->deleteJson('/api/favorites/'.$anime->id)
            ->assertOk()
            ->assertJsonPath('favorited', false);

        $this->withToken($tokenA)->getJson('/api/favorites')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.judul', 'Kopi Sebelum Hujan');
    }
}
