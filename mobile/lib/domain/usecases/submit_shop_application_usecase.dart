import '../repositories/shop_repository.dart';

class SubmitShopApplicationUseCase {
  SubmitShopApplicationUseCase(this.repository);

  final ShopRepository repository;

  Future<void> call(Map<String, String> fields) =>
      repository.submitApplication(fields);
}
