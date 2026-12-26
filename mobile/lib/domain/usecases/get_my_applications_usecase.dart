import '../entities/shop_application_entity.dart';
import '../repositories/shop_repository.dart';

class GetMyApplicationsUseCase {
  GetMyApplicationsUseCase(this.repository);

  final ShopRepository repository;

  Future<List<ShopApplicationEntity>> call() => repository.getMyApplications();
}
