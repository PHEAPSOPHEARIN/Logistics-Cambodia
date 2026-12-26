import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/usecases/login_usecase.dart';
import '../../providers.dart';
import '../common/action_controller.dart';

final loginControllerProvider =
    StateNotifierProvider.autoDispose<LoginController, AsyncValue<void>>(
      (ref) => LoginController(ref.watch(loginUseCaseProvider)),
    );

class LoginController extends ActionController {
  LoginController(this.loginUseCase);

  final LoginUseCase loginUseCase;

  Future<bool> login(String identifier, String password) =>
      run(() => loginUseCase(identifier, password));
}
