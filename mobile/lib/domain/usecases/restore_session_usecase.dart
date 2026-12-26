import '../repositories/auth_repository.dart';

class RestoreSessionUseCase {
  RestoreSessionUseCase(this.repository);

  final AuthRepository repository;

  Future<void> call() => repository.restore();
}
