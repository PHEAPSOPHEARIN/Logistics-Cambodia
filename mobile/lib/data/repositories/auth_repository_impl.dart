import '../../domain/entities/user_entity.dart';
import '../../domain/repositories/auth_repository.dart';
import '../services/auth_service.dart';

class AuthRepositoryImpl implements AuthRepository {
  AuthRepositoryImpl(this.service);

  final AuthService service;

  @override
  UserEntity? get currentUser => service.user?.toEntity();

  @override
  Stream<UserEntity?> get userChanges =>
      service.userChanges.map((model) => model?.toEntity());

  @override
  Future<void> restore() => service.restore();

  @override
  Future<void> login(String identifier, String password) =>
      service.login(identifier, password);

  @override
  Future<void> register({
    required String name,
    required String phone,
    required String password,
    String? email,
  }) => service.register(
    name: name,
    phone: phone,
    password: password,
    email: email,
  );

  @override
  Future<void> logout() => service.logout();
}
