/// Dependency injection: service -> repository -> use case.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/constants/api_constants.dart';
import 'data/repositories/auth_repository_impl.dart';
import 'data/repositories/shop_repository_impl.dart';
import 'data/services/api_service.dart';
import 'data/services/auth_service.dart';
import 'data/services/shop_service.dart';
import 'data/services/token_store.dart';
import 'domain/repositories/auth_repository.dart';
import 'domain/repositories/shop_repository.dart';
import 'domain/usecases/get_my_applications_usecase.dart';
import 'domain/usecases/get_provinces_usecase.dart';
import 'domain/usecases/login_usecase.dart';
import 'domain/usecases/logout_usecase.dart';
import 'domain/usecases/register_usecase.dart';
import 'domain/usecases/restore_session_usecase.dart';
import 'domain/usecases/submit_shop_application_usecase.dart';

// Services. Tests override apiServiceProvider and storeProvider.
final apiServiceProvider = Provider((ref) => ApiService(apiUrl));
final storeProvider = Provider<Store>((ref) => const SecureStore());
final authServiceProvider = Provider(
  (ref) => AuthService(ref.watch(apiServiceProvider), ref.watch(storeProvider)),
);
final shopServiceProvider = Provider(
  (ref) => ShopService(
    ref.watch(apiServiceProvider),
    ref.watch(authServiceProvider),
    ref.watch(storeProvider),
  ),
);

// Repositories.
final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => AuthRepositoryImpl(ref.watch(authServiceProvider)),
);
final shopRepositoryProvider = Provider<ShopRepository>(
  (ref) => ShopRepositoryImpl(ref.watch(shopServiceProvider)),
);

// Use cases.
final restoreSessionUseCaseProvider = Provider(
  (ref) => RestoreSessionUseCase(ref.watch(authRepositoryProvider)),
);
final loginUseCaseProvider = Provider(
  (ref) => LoginUseCase(ref.watch(authRepositoryProvider)),
);
final registerUseCaseProvider = Provider(
  (ref) => RegisterUseCase(ref.watch(authRepositoryProvider)),
);
final logoutUseCaseProvider = Provider(
  (ref) => LogoutUseCase(ref.watch(authRepositoryProvider)),
);
final getProvincesUseCaseProvider = Provider(
  (ref) => GetProvincesUseCase(ref.watch(shopRepositoryProvider)),
);
final submitShopApplicationUseCaseProvider = Provider(
  (ref) => SubmitShopApplicationUseCase(ref.watch(shopRepositoryProvider)),
);
final getMyApplicationsUseCaseProvider = Provider(
  (ref) => GetMyApplicationsUseCase(ref.watch(shopRepositoryProvider)),
);
