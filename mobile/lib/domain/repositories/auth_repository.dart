import '../entities/user_entity.dart';

abstract class AuthRepository {
  UserEntity? get currentUser;

  /// Emits on sign in, token refresh and sign out.
  Stream<UserEntity?> get userChanges;

  Future<void> restore();
  Future<void> login(String identifier, String password);
  Future<void> register({
    required String name,
    required String phone,
    required String password,
    String? email,
  });
  Future<void> logout();
}
