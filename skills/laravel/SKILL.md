---
name: laravel
description: Laravel 12/13 + PHP 8.3/8.4: Eloquent, FormRequest/Resource/Policy, Blade, Vite, Pest, queues. Use for Laravel apps.
compatibility: coding-agent
---

# Laravel 12/13 + PHP 8.3

Latest stable as of 2026-11: **Laravel 13.43 / 12.x** (PHP 8.3+ required for 13.x, PHP 8.2+ for 12.x), **PHP 8.3/8.4** recommended. Eloquent 11, Vite 6, Pest 3, `composer audit` clean.

## Quick patterns

Scaffold:

```bash
composer create-project laravel/laravel my_app
cd my_app && php artisan migrate && pnpm install && pnpm run dev
php artisan test  # Pest
```

Route → FormRequest → Action → Resource:

```php
// routes/api.php
Route::middleware('auth:sanctum')->post('/items', [ItemController::class, 'store']);

// app/Http/Requests/StoreItemRequest.php
class StoreItemRequest extends FormRequest {
    public function authorize(): bool { return $this->user()->can('create', Item::class); }
    public function rules(): array { return ['name' => 'required|string|max:255', 'price' => 'required|numeric|min:0']; }
}

// app/Http/Controllers/ItemController.php
class ItemController extends Controller {
    public function store(StoreItemRequest $req, CreateItem $action): ItemResource {
        $item = $action->handle($req->validated());
        return new ItemResource($item);
    }
}

// app/Models/Item.php
class Item extends Model {
    protected $fillable = ['name','price'];
    protected $casts = ['price' => 'decimal:2'];
}

// app/Http/Resources/ItemResource.php
class ItemResource extends JsonResource {
    public function toArray(Request $request): array { return ['id'=>$this->id,'name'=>$this->name,'price'=>$this->price]; }
}
```

Policy + Eloquent eager loads:

```php
// prevent N+1
$items = Item::with('user')->paginate();
// Blade XSS safety: {{ $var }} escapes, only {{!! !!}} for trusted HTML
```

`composer.json` audit & Vite:

```bash
composer audit
pnpm run build # vite manifest
```

## Pitfalls

- Mass assignment: always set `$fillable`/`$guarded`; validate via `FormRequest`, never trust `$request->all()`.
- N+1: `with()`/`withCount()` on every Eloquent loop; enable `Model::preventLazyLoading()` in tests.
- Blade `{!! !!}` leaks XSS: use `{{ }}`; escape JSON via `@json`.
- Migration destructive `dropColumn`/`renameColumn` without backfill: split into add → backfill → drop.
- Middleware order & `auth:sanctum` vs `auth` mixup breaks API.
- `config:cache` staleness after `.env` change: rerun `php artisan config:clear` in dev.
- Run `php artisan test` (Pest) + `composer audit` before PR; commit `composer.lock`.
