import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/province_entity.dart';
import '../../domain/usecases/submit_shop_application_usecase.dart';
import '../../providers.dart';
import '../common/action_controller.dart';

final provincesProvider = FutureProvider.autoDispose<List<ProvinceEntity>>(
  (ref) => ref.watch(getProvincesUseCaseProvider)(),
);

final applyShopControllerProvider =
    StateNotifierProvider.autoDispose<ApplyShopController, AsyncValue<void>>(
      (ref) =>
          ApplyShopController(ref.watch(submitShopApplicationUseCaseProvider)),
    );

class ApplyShopController extends ActionController {
  ApplyShopController(this.submitApplication);

  final SubmitShopApplicationUseCase submitApplication;

  Future<bool> submit(Map<String, String> fields) =>
      run(() => submitApplication(fields));
}
