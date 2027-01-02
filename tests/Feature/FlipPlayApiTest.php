<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Content;
use App\Models\Review;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\CreatorSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([
            CreatorSeeder::class,
            CategorySeeder::class,
        ]);
    }

    public function test_user_can_register_and_cannot_inject_creator_role(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Budi Santoso',
            'email' => 'budi@flipplay.test',
            'password' => 'secret123',
            'role' => 'creator',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('message', 'User registered successfully')
            ->assertJsonPath('user.email', 'budi@flipplay.test')
            ->assertJsonPath('user.role', 'user');

        $this->assertDatabaseHas('users', [
            'email' => 'budi@flipplay.test',
            'role' => 'user',
        ]);
    }

    public function test_register_validation_failure_returns_422_json(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => '',
            'email' => 'not-an-email',
            'password' => '123',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_login_me_and_logout_blacklists_token(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Ani Reader',
            'email' => 'ani@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(201);

        // Wrong password -> 401
        $this->postJson('/api/auth/login', [
            'email' => 'ani@flipplay.test',
            'password' => 'wrongpass',
        ])->assertStatus(401)
            ->assertJsonPath('message', 'Invalid email or password');

        // Correct login -> 200 + token
        $login = $this->postJson('/api/auth/login', [
            'email' => 'ani@flipplay.test',
            'password' => 'password123',
        ]);

        $login->assertStatus(200)
            ->assertJsonStructure(['message', 'user', 'token']);

        $token = $login->json('token');

        // Simulate fresh HTTP request state (no token)
        auth('api')->unsetToken();
        auth()->forgetGuards();

        // /api/auth/me without token -> 401
        $this->getJson('/api/auth/me')->assertStatus(401);

        // /api/auth/me with valid token -> 200
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/auth/me')
            ->assertStatus(200)
            ->assertJsonPath('user.email', 'ani@flipplay.test');

        // Logout invalidates token
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/auth/logout')
            ->assertStatus(200)
            ->assertJsonPath('message', 'Successfully logged out');

        // Simulate fresh HTTP request state after logout
        auth('api')->unsetToken();
        auth()->forgetGuards();

        // Using logged-out token must be rejected with 401
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/auth/me')
            ->assertStatus(401);
    }

    public function test_public_routes_can_be_accessed_without_token(): void
    {
        $creator = User::where('role', 'creator')->firstOrFail();
        $manhwa = Category::where('slug', 'manhwa')->firstOrFail();

        $content = Content::create([
            'user_id' => $creator->id,
            'category_id' => $manhwa->id,
            'title' => 'Solo Leveling',
            'slug' => 'solo-leveling',
            'creator_name' => 'Chugong',
            'genre' => 'Action, Fantasy',
            'status' => 'completed',
            'is_published' => true,
        ]);

        $this->getJson('/api/categories')
            ->assertStatus(200)
            ->assertJsonCount(5, 'data');

        $this->getJson('/api/contents?category=manhwa')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Solo Leveling');

        $this->getJson('/api/contents/'.$content->id)
            ->assertStatus(200)
            ->assertJsonPath('data.slug', 'solo-leveling');
    }

    public function test_creator_studio_rejects_guest_and_regular_user_but_allows_creator_crud_with_upload(): void
    {
        Storage::fake('public');

        $category = Category::where('slug', 'manga')->firstOrFail();

        // 1. Guest without token -> 401
        $this->getJson('/api/creator-studio/contents')->assertStatus(401);
        $this->postJson('/api/creator-studio/contents', [])->assertStatus(401);

        // 2. Regular user -> 403 Forbidden
        $this->postJson('/api/auth/register', [
            'name' => 'Regular User',
            'email' => 'regular@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(201);

        $userToken = $this->postJson('/api/auth/login', [
            'email' => 'regular@flipplay.test',
            'password' => 'password123',
        ])->json('token');

        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->getJson('/api/creator-studio/contents')
            ->assertStatus(403)
            ->assertJsonPath('message', 'Forbidden');

        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->postJson('/api/creator-studio/contents', [
                'category_id' => $category->id,
                'title' => 'Forbidden Manga',
                'creator_name' => 'Anon',
                'genre' => 'Action',
            ])
            ->assertStatus(403);

        // 3. Creator account (from CreatorSeeder) -> Full CRUD + File Upload
        auth('api')->forgetUser();
        $creatorToken = $this->postJson('/api/auth/login', [
            'email' => 'creator@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(200)->json('token');

        // Reject invalid file type (PDF instead of image)
        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->post('/api/creator-studio/contents', [
                'category_id' => $category->id,
                'title' => 'Invalid Upload Test',
                'creator_name' => 'Author',
                'genre' => 'Drama',
                'thumbnail' => UploadedFile::fake()->create('malware.pdf', 100, 'application/pdf'),
            ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['thumbnail']);

        // Reject oversized image (> 10240 KB)
        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->post('/api/creator-studio/contents', [
                'category_id' => $category->id,
                'title' => 'Oversized Upload Test',
                'creator_name' => 'Author',
                'genre' => 'Drama',
                'thumbnail' => UploadedFile::fake()->image('huge.jpg')->size(11000),
            ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['thumbnail']);

        // Create content with valid image upload
        $createResponse = $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->post('/api/creator-studio/contents', [
                'category_id' => $category->id,
                'title' => 'Chainsaw Man',
                'creator_name' => 'Tatsuki Fujimoto',
                'genre' => 'Action, Dark Fantasy',
                'synopsis' => 'Denji merges with Pochita.',
                'release_year' => 2018,
                'total_episodes_or_chapters' => 180,
                'rating' => 8.75,
                'status' => 'ongoing',
                'thumbnail' => UploadedFile::fake()->image('chainsaw.jpg', 600, 900),
            ], ['Accept' => 'application/json']);

        $createResponse->assertStatus(201)
            ->assertJsonPath('data.title', 'Chainsaw Man');

        $contentId = $createResponse->json('data.id');
        $firstThumbPath = $createResponse->json('data.thumbnail_path');
        $thumbUrl = $createResponse->json('data.thumbnail_url');

        $this->assertNotNull($firstThumbPath);
        $this->assertStringContainsString('/storage/contents/', $thumbUrl);
        Storage::disk('public')->assertExists($firstThumbPath);

        // Read in Creator Studio
        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->getJson('/api/creator-studio/contents/'.$contentId)
            ->assertStatus(200)
            ->assertJsonPath('data.title', 'Chainsaw Man');

        // Update with PATCH + new thumbnail via _method spoofing
        $updateResponse = $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->post('/api/creator-studio/contents/'.$contentId, [
                '_method' => 'PATCH',
                'title' => 'Chainsaw Man Part 2',
                'thumbnail' => UploadedFile::fake()->image('chainsaw-v2.png', 600, 900),
            ], ['Accept' => 'application/json']);

        $updateResponse->assertStatus(200)
            ->assertJsonPath('data.title', 'Chainsaw Man Part 2');

        $secondThumbPath = $updateResponse->json('data.thumbnail_path');
        Storage::disk('public')->assertMissing($firstThumbPath);
        Storage::disk('public')->assertExists($secondThumbPath);

        // Delete content also removes thumbnail
        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->deleteJson('/api/creator-studio/contents/'.$contentId)
            ->assertStatus(200);

        Storage::disk('public')->assertMissing($secondThumbPath);
        $this->assertDatabaseMissing('contents', ['id' => $contentId]);
    }

    public function test_authenticated_user_can_manage_personal_collections(): void
    {
        $creator = User::where('role', 'creator')->firstOrFail();
        $film = Category::where('slug', 'film')->firstOrFail();

        $content = Content::create([
            'user_id' => $creator->id,
            'category_id' => $film->id,
            'title' => 'Interstellar',
            'slug' => 'interstellar',
            'creator_name' => 'Christopher Nolan',
            'genre' => 'Sci-Fi',
            'is_published' => true,
        ]);

        $draftContent = Content::create([
            'user_id' => $creator->id,
            'category_id' => $film->id,
            'title' => 'Unreleased Draft',
            'slug' => 'unreleased-draft',
            'creator_name' => 'Christopher Nolan',
            'genre' => 'Sci-Fi',
            'is_published' => false,
        ]);

        // Unauthenticated -> 401
        $this->getJson('/api/collections')->assertStatus(401);
        $this->postJson('/api/collections', ['content_id' => $content->id])->assertStatus(401);

        $this->postJson('/api/auth/register', [
            'name' => 'Movie Fan',
            'email' => 'fan@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(201);

        $token = $this->postJson('/api/auth/login', [
            'email' => 'fan@flipplay.test',
            'password' => 'password123',
        ])->json('token');

        // Unpublished content cannot be added -> 422
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/collections', [
                'content_id' => $draftContent->id,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['content_id']);

        $created = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/collections', [
                'content_id' => $content->id,
                'status' => 'watching',
                'progress' => 1,
            ]);

        $created->assertStatus(201)
            ->assertJsonPath('data.status', 'watching');

        $collectionId = $created->json('data.id');

        // Duplicate content in same user's collection -> 409
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/collections', [
                'content_id' => $content->id,
            ])
            ->assertStatus(409);

        // List collections
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/collections')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.content.id', $content->id);

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->patchJson('/api/collections/'.$collectionId, [
                'status' => 'completed',
                'progress' => 1,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'completed');

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->deleteJson('/api/collections/'.$collectionId)
            ->assertStatus(200);
    }

    public function test_creator_cannot_access_or_add_to_collections(): void
    {
        $creator = User::where('role', 'creator')->firstOrFail();
        $film = Category::where('slug', 'film')->firstOrFail();

        $content = Content::create([
            'user_id' => $creator->id,
            'category_id' => $film->id,
            'title' => 'Inception',
            'slug' => 'inception',
            'creator_name' => 'Christopher Nolan',
            'genre' => 'Sci-Fi',
            'is_published' => true,
        ]);

        // Seed one collection belonging to a regular user to test creator PATCH/DELETE rejection
        $this->postJson('/api/auth/register', [
            'name' => 'Reader User',
            'email' => 'reader-owner@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(201);

        $userToken = $this->postJson('/api/auth/login', [
            'email' => 'reader-owner@flipplay.test',
            'password' => 'password123',
        ])->json('token');

        $collectionId = $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->postJson('/api/collections', [
                'content_id' => $content->id,
                'status' => 'plan_to_consume',
                'progress' => 0,
            ])
            ->assertStatus(201)
            ->json('data.id');

        // Switch to creator token
        auth('api')->unsetToken();
        auth()->forgetGuards();

        $creatorToken = $this->postJson('/api/auth/login', [
            'email' => 'creator@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(200)->json('token');

        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->getJson('/api/collections')
            ->assertStatus(403)
            ->assertJsonPath('message', 'Forbidden');

        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->postJson('/api/collections', [
                'content_id' => $content->id,
                'status' => 'watching',
                'progress' => 1,
            ])
            ->assertStatus(403)
            ->assertJsonPath('message', 'Forbidden');

        $this->assertDatabaseMissing('collections', [
            'user_id' => $creator->id,
            'content_id' => $content->id,
        ]);

        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->patchJson('/api/collections/'.$collectionId, [
                'status' => 'completed',
            ])
            ->assertStatus(403);

        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->deleteJson('/api/collections/'.$collectionId)
            ->assertStatus(403);
    }

    public function test_user_can_review_published_content_and_creator_can_view_and_reply(): void
    {
        $creator = User::where('role', 'creator')->firstOrFail();
        $anime = Category::where('slug', 'anime')->firstOrFail();

        $content = Content::create([
            'user_id' => $creator->id,
            'category_id' => $anime->id,
            'title' => 'Frieren Review Target',
            'slug' => 'frieren-review-target',
            'creator_name' => 'Madhouse',
            'genre' => 'Fantasy',
            'is_published' => true,
        ]);

        $draftContent = Content::create([
            'user_id' => $creator->id,
            'category_id' => $anime->id,
            'title' => 'Draft Content',
            'slug' => 'draft-content',
            'creator_name' => 'Madhouse',
            'genre' => 'Fantasy',
            'is_published' => false,
        ]);

        // Public can view reviews on published content, but 404 on draft
        $this->getJson('/api/contents/'.$content->id.'/reviews')
            ->assertStatus(200)
            ->assertJsonPath('meta.total_reviews', 0);

        $this->getJson('/api/contents/'.$draftContent->id.'/reviews')->assertStatus(404);

        // Guest cannot submit review or view creator studio reviews
        $this->postJson('/api/contents/'.$content->id.'/reviews', [
            'rating' => 5,
            'comment' => 'Bagus sekali!',
        ])->assertStatus(401);

        $this->getJson('/api/creator-studio/reviews')->assertStatus(401);

        // Register & login regular user
        $this->postJson('/api/auth/register', [
            'name' => 'Reviewer Satu',
            'email' => 'reviewer1@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(201);

        $userToken = $this->postJson('/api/auth/login', [
            'email' => 'reviewer1@flipplay.test',
            'password' => 'password123',
        ])->json('token');

        // User cannot access creator studio reviews
        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->getJson('/api/creator-studio/reviews')
            ->assertStatus(403);

        // Backend validation: empty, whitespace-only, < 10 chars, and > 500 chars must fail with 422
        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->postJson('/api/contents/'.$content->id.'/reviews', [
                'rating' => 5,
                'comment' => '',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['comment']);

        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->postJson('/api/contents/'.$content->id.'/reviews', [
                'rating' => 5,
                'comment' => '            ',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['comment']);

        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->postJson('/api/contents/'.$content->id.'/reviews', [
                'rating' => 5,
                'comment' => 'Bagus nih',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['comment']);

        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->postJson('/api/contents/'.$content->id.'/reviews', [
                'rating' => 5,
                'comment' => str_repeat('a', 501),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['comment']);

        // User submits review
        $created = $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->postJson('/api/contents/'.$content->id.'/reviews', [
                'rating' => 5,
                'comment' => 'Cerita sangat menyentuh dan animasi memukau.',
            ]);

        $created->assertStatus(201)
            ->assertJsonPath('data.rating', 5)
            ->assertJsonPath('data.user.name', 'Reviewer Satu');

        $reviewId = $created->json('data.id');

        // Duplicate review by same user -> 409
        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->postJson('/api/contents/'.$content->id.'/reviews', [
                'rating' => 4,
                'comment' => 'Ulasan kedua pada media yang sama.',
            ])
            ->assertStatus(409);

        // User updates own review (rejects whitespace-only update with 422)
        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->patchJson('/api/reviews/'.$reviewId, [
                'comment' => '            ',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['comment']);

        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->patchJson('/api/reviews/'.$reviewId, [
                'rating' => 4,
                'comment' => 'Cerita sangat menyentuh, musiknya luar biasa.',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.rating', 4);

        // Another user cannot update or delete someone else's review -> 403
        $this->postJson('/api/auth/register', [
            'name' => 'Reviewer Lain',
            'email' => 'other-reviewer@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(201);

        auth('api')->unsetToken();
        auth()->forgetGuards();

        $otherUserToken = $this->postJson('/api/auth/login', [
            'email' => 'other-reviewer@flipplay.test',
            'password' => 'password123',
        ])->json('token');

        $this->withHeader('Authorization', 'Bearer '.$otherUserToken)
            ->patchJson('/api/reviews/'.$reviewId, [
                'comment' => 'Mencoba mengubah ulasan milik pengguna lain.',
            ])
            ->assertStatus(403);

        $this->withHeader('Authorization', 'Bearer '.$otherUserToken)
            ->deleteJson('/api/reviews/'.$reviewId)
            ->assertStatus(403);

        // Submitting review without optional rating defaults rating to 5
        $this->withHeader('Authorization', 'Bearer '.$otherUserToken)
            ->postJson('/api/contents/'.$content->id.'/reviews', [
                'comment' => 'Ulasan tanpa field rating tetap diterima dengan default 5.',
            ])
            ->assertStatus(201)
            ->assertJsonPath('data.rating', 5);

        $otherReviewId = Review::where('content_id', $content->id)
            ->where('user_id', User::where('email', 'other-reviewer@flipplay.test')->firstOrFail()->id)
            ->firstOrFail()->id;

        $this->withHeader('Authorization', 'Bearer '.$otherUserToken)
            ->deleteJson('/api/reviews/'.$otherReviewId)
            ->assertStatus(200);

        auth('api')->unsetToken();
        auth()->forgetGuards();

        // User cannot reply via creator studio endpoint
        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->patchJson('/api/creator-studio/reviews/'.$reviewId.'/reply', [
                'creator_reply' => 'Halo',
            ])
            ->assertStatus(403);

        // Switch to creator token
        auth('api')->unsetToken();
        auth()->forgetGuards();

        $creatorToken = $this->postJson('/api/auth/login', [
            'email' => 'creator@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(200)->json('token');

        // Creator cannot submit a user review -> 403
        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->postJson('/api/contents/'.$content->id.'/reviews', [
                'rating' => 5,
                'comment' => 'Creator trying to review',
            ])
            ->assertStatus(403);

        // Creator sees incoming reviews in Creator Studio
        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->getJson('/api/creator-studio/reviews?status=unreplied')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $reviewId);

        // Creator replies to review
        $this->withHeader('Authorization', 'Bearer '.$creatorToken)
            ->patchJson('/api/creator-studio/reviews/'.$reviewId.'/reply', [
                'creator_reply' => 'Terima kasih banyak atas ulasan dan apresiasinya!',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.creator_reply', 'Terima kasih banyak atas ulasan dan apresiasinya!');

        // Another creator who does NOT own the content gets 403
        $otherCreator = User::create([
            'name' => 'Other Creator',
            'email' => 'other-creator@flipplay.test',
            'password' => 'password123',
        ]);
        $otherCreator->role = 'creator';
        $otherCreator->save();

        auth('api')->unsetToken();
        auth()->forgetGuards();

        $otherCreatorToken = $this->postJson('/api/auth/login', [
            'email' => 'other-creator@flipplay.test',
            'password' => 'password123',
        ])->assertStatus(200)->json('token');

        $this->withHeader('Authorization', 'Bearer '.$otherCreatorToken)
            ->patchJson('/api/creator-studio/reviews/'.$reviewId.'/reply', [
                'creator_reply' => 'Bukan konten saya',
            ])
            ->assertStatus(403);

        // Public endpoint now displays both review and creator reply
        auth('api')->unsetToken();
        auth()->forgetGuards();

        $this->getJson('/api/contents/'.$content->id.'/reviews')
            ->assertStatus(200)
            ->assertJsonPath('meta.total_reviews', 1)
            ->assertJsonPath('meta.average_rating', 4)
            ->assertJsonPath('meta.has_more', false)
            ->assertJsonPath('data.0.creator_reply', 'Terima kasih banyak atas ulasan dan apresiasinya!');

        // Limit query caps returned items while preserving total_reviews and has_more
        $secondReviewer = User::create([
            'name' => 'Reviewer Dua',
            'email' => 'reviewer2@flipplay.test',
            'password' => 'password123',
        ]);
        $secondReviewer->reviews()->create([
            'content_id' => $content->id,
            'rating' => 5,
            'comment' => 'Ulasan kedua yang lebih baru.',
        ]);

        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->getJson('/api/contents/'.$content->id.'/reviews?limit=1')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total_reviews', 2)
            ->assertJsonPath('meta.has_more', true)
            ->assertJsonPath('meta.own_review.id', $reviewId);

        // Dedicated full reviews Blade page renders 200 for published content and 404 for draft
        $this->get('/contents/'.$content->slug.'/reviews')
            ->assertStatus(200)
            ->assertSee('Frieren Review Target')
            ->assertSee('Rating Ulasan');

        $this->get('/contents/'.$draftContent->slug.'/reviews')
            ->assertStatus(404);

        // Original user can delete own review
        $this->withHeader('Authorization', 'Bearer '.$userToken)
            ->deleteJson('/api/reviews/'.$reviewId)
            ->assertStatus(200);

        $this->assertDatabaseMissing('reviews', ['id' => $reviewId]);
    }

    public function test_blade_catalog_page_renders_successfully(): void
    {
        $this->get('/')->assertStatus(200)->assertSee('Sorotan katalog')->assertSee('catalog-sort')->assertSee('detail-collection')->assertSee('detail-reviews');
        $this->get('/collections')->assertStatus(200)->assertSee('Koleksi Saya');
        $this->get('/creator-studio')->assertStatus(200)->assertSee('Ulasan Masuk');
        $this->get('/contents')->assertStatus(200)->assertSee('FlipPlay');
        $this->get('/demo')->assertStatus(200)->assertSee('FlipPlay');
    }
}
