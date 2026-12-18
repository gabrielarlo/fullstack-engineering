---
name: flutter
description: Flutter 3.50 + Dart 3.14: widgets, state (Riverpod/Bloc), navigation (GoRouter), null safety, records/patterns/sealed, flutter_lints. Use for Flutter mobile/web/desktop apps.
compatibility: coding-agent
---

# Flutter 3.50 + Dart 3.14

Latest stable as of 2026-11: **Flutter 3.50.1** with **Dart 3.14** (also 3.47.9 / Dart 3.13). Requires sound null safety, `flutter_lints` 5.x, `analysis_options.yaml` with `strict-casts` / `strict-inference`.

## Quick patterns

Create & run:

```bash
flutter create --org com.example my_app
cd my_app && flutter pub get && flutter analyze && flutter test
flutter run -d chrome   # or ios/android
```

Widget (const, null-safe, sealed variant):

```dart
// lib/src/user/user.dart: sealed model (Dart 3.14)
sealed class UserState {}
final class Loading extends UserState {}
final class Data extends UserState { const Data(this.name); final String name; }
final class Error extends UserState { const Error(this.message); final String message; }

// lib/src/user/user_card.dart
import 'package:flutter/material.dart';
class UserCard extends StatelessWidget {
  const UserCard({super.key, required this.name});
  final String name;
  @override
  Widget build(BuildContext context) {
    return Card(child: ListTile(title: Text(name)));
  }
}
```

State: Riverpod 2.x + AsyncValue:

```dart
final userProvider = FutureProvider<User>((ref) async {
  final repo = ref.watch(userRepoProvider);
  return repo.fetch();
});
class UserView extends ConsumerWidget {
  const UserView({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(userProvider);
    return async.when(
      loading: () => const CircularProgressIndicator(),
      error: (e, _) => Text('Error: $e'),
      data: (u) => UserCard(name: u.name),
    );
  }
}
```

Navigation: GoRouter:

```dart
final router = GoRouter(routes: [
  GoRoute(path: '/', builder: (_, __) => const HomePage()),
  GoRoute(path: '/user/:id', builder: (_, s) => UserPage(id: s.pathParameters['id']!)),
]);
```

Testing:

```dart
testWidgets('card shows name', (t) async {
  await t.pumpWidget(const MaterialApp(home: UserCard(name: 'Ada')));
  expect(find.text('Ada'), findsOneWidget);
});
```

`analysis_options.yaml`:

```yaml
include: package:flutter_lints/flutter.yaml
analyzer:
  language: { strict-casts: true, strict-inference: true }
```

## Pitfalls

- Never use `BuildContext` after `await` without `if (!mounted) return;` / `context.mounted` check.
- `setState` after `dispose` leaks: cancel `Timer`/`Subscription` in `dispose`, check `mounted`.
- Missing `key` on list children breaks reconciliation; `const` constructors reduce rebuilds.
- `dynamic`/`!` overuse hides null-safety: prefer `?` + pattern matching, exhaustive `switch` on sealed.
- Run `flutter analyze` + `dart format` before PR; pubspec `flutter:` assets must be declared.
- Purge-safe TailAdmin-style tokens: define `ThemeExtension`, don't inline magic `Color(0xFF…)`.
