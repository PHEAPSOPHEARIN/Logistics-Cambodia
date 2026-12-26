import '../repositories/auth_repository.dart';

class RegisterUseCase {
  RegisterUseCase(this.repository);

  final AuthRepository repository;

  Future<void> call({
    required String name,
    required String phone,
    required String password,
    String? email,
  }) => repository.register(
    name: name,
    phone: phone,
    password: password,
    email: email,
  );
}
