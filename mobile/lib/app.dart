import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/constants/app_colors.dart';
import 'domain/entities/user_entity.dart';
import 'presentation/auth/auth_controller.dart';
import 'presentation/auth/login_page.dart';
import 'presentation/home/home_page.dart';

class LogisticsApp extends ConsumerStatefulWidget {
  const LogisticsApp({super.key});

  @override
  ConsumerState<LogisticsApp> createState() => _LogisticsAppState();
}

class _LogisticsAppState extends ConsumerState<LogisticsApp> {
  final _navigator = GlobalKey<NavigatorState>();

  @override
  Widget build(BuildContext context) {
    // On sign in or out, drop screens stacked above the first one.
    ref.listen<AsyncValue<UserEntity?>>(authControllerProvider, (
      previous,
      next,
    ) {
      if (previous?.valueOrNull?.uuid != next.valueOrNull?.uuid) {
        _navigator.currentState?.popUntil((route) => route.isFirst);
      }
    });
    final auth = ref.watch(authControllerProvider);

    return MaterialApp(
      title: 'Logistics',
      navigatorKey: _navigator,
      theme: ThemeData(
        colorSchemeSeed: AppColors.primary,
        inputDecorationTheme: const InputDecorationTheme(
          border: OutlineInputBorder(),
        ),
      ),
      home: auth.when(
        loading: () =>
            const Scaffold(body: Center(child: CircularProgressIndicator())),
        error: (_, __) => const LoginPage(),
        data: (user) => user == null ? const LoginPage() : HomePage(user: user),
      ),
    );
  }
}
