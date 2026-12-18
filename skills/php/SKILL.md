---
name: php
description: PHP 8.3/8.4: types, enums, readonly, fibers, attributes, Composer. Use for PHP apps/libraries.
compatibility: coding-agent
---

# PHP 8.3/8.4

Latest 2026-11: **PHP 8.4** (8.3 still supported), **Composer 2.8**, `declare(strict_types=1)` default.

## Quick patterns

Typed readonly + enum + match:

```php
<?php declare(strict_types=1);
enum Status: string { case Draft = 'draft'; case Published = 'published'; }
final readonly class Post {
    public function __construct(public string $title, public Status $status) {}
}
$label = match($post->status) { Status::Draft => 'draft', Status::Published => 'live' };
```

DI via constructor promotion:

```php
final class CreatePost {
    public function __construct(private PostRepository $repo) {}
    public function handle(string $title): Post { return $this->repo->create($title); }
}
```

`composer.json` audit:

```bash
composer validate && composer audit && vendor/bin/phpunit --testdox
```

## Pitfalls

- Always `declare(strict_types=1)`; avoid `mixed` where typed works.
- No `isset`/`empty` confusion: use `??` + `=== null`.
- PSR-12 + `phpstan`/`psalm` strict; never commit secrets.
