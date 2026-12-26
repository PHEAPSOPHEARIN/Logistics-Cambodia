import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/usecases/register_usecase.dart';
import '../../providers.dart';
import '../common/action_controller.dart';

final registerControllerProvider =
    StateNotifierProvider.autoDispose<RegisterController, AsyncValue<void>>(
      (ref) => RegisterController(ref.watch(registerUseCaseProvider)),
    );

class RegisterController extends ActionController {
  RegisterController(this.registerUseCase);

  final RegisterUseCase registerUseCase;

  Future<bool> register({
    required String name,
    required String phone,
    required String password,
    String? email,
  }) => run(
    () => registerUseCase(
      name: name,
      phone: phone,
      password: password,
      email: email,
    ),
  );
}
