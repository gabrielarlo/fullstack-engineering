---
name: dart
description: Dart 3.14: null safety, records/patterns/sealed, async, lints. Use for Dart libraries/CLIs (Flutter covered by flutter skill).
compatibility: coding-agent
---

# Dart 3.14

Latest 2026-11: **Dart 3.14** (with Flutter 3.50.1) / **3.13.7** (with Flutter 3.47.9), sound null safety, `dart analyze` + `dart format`.

## Quick patterns

Records, patterns, sealed:

```dart
sealed class Result<T> {}
final class Ok<T> extends Result<T> { const Ok(this.value); final T value; }
final class Err<T> extends Result<T> { const Err(this.error); final String error; }

String describe<T>(Result<T> r) => switch (r) {
  Ok(:final value) => 'ok $value',
  Err(:final error) => 'err $error',
};

({String name, int age}) parse(Map<String, dynamic> j) => (name: j['name'] as String, age: j['age'] as int);
```

`analysis_options.yaml`:

```yaml
include: package:lints/recommended.yaml
analyzer:
  language: { strict-casts: true, strict-inference: true }
  errors: { invalid_annotation_target: ignore }
```

Testing:

```dart
import 'package:test/test.dart';
void main() { test('describe ok', () => expect(describe(const Ok(1)), 'ok 1')); }
```

## Pitfalls

- Avoid `dynamic`/`!`: use `?` + exhaustive `switch` on sealed.
- `late` only with guaranteed init; prefer `final` + factory.
- `dart analyze` + `dart format` before PR; declare `sdk: ">=3.3.0 <4.0.0"` in `pubspec.yaml`.
