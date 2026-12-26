import '../repositories/auth_repository.dart';

class LoginUseCase {
  LoginUseCase(this.repository);

  final AuthRepository repository;

  Future<void> call(String identifier, String password) =>
      repository.login(identifier, password);
}
