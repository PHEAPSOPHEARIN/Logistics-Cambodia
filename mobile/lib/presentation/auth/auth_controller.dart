import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/user_entity.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../domain/usecases/logout_usecase.dart';
import '../../domain/usecases/restore_session_usecase.dart';
import '../../providers.dart';

final authControllerProvider =
    StateNotifierProvider<AuthController, AsyncValue<UserEntity?>>((ref) {
      return AuthController(
        ref.watch(authRepositoryProvider),
        ref.watch(restoreSessionUseCaseProvider),
        ref.watch(logoutUseCaseProvider),
      );
    });

/// Who is signed in. Loading until the saved session has been restored.
class AuthController extends StateNotifier<AsyncValue<UserEntity?>> {
  AuthController(this.repository, this.restoreSession, this.logoutUseCase)
    : super(const AsyncValue.loading()) {
    _subscription = repository.userChanges.listen(
      (user) => state = AsyncValue.data(user),
    );
    _restore();
  }

  final AuthRepository repository;
  final RestoreSessionUseCase restoreSession;
  final LogoutUseCase logoutUseCase;
  late final StreamSubscription<UserEntity?> _subscription;

  Future<void> _restore() async {
    try {
      await restoreSession();
    } finally {
      if (mounted) state = AsyncValue.data(repository.currentUser);
    }
  }

  Future<void> logout() => logoutUseCase();

  @override
  void dispose() {
    _subscription.cancel();
    super.dispose();
  }
}
