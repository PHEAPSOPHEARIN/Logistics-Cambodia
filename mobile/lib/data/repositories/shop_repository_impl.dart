import '../../domain/entities/province_entity.dart';
import '../../domain/entities/shop_application_entity.dart';
import '../../domain/repositories/shop_repository.dart';
import '../services/shop_service.dart';

class ShopRepositoryImpl implements ShopRepository {
  ShopRepositoryImpl(this.service);

  final ShopService service;

  @override
  Future<List<ProvinceEntity>> getProvinces() async {
    final models = await service.provinces();
    return [for (final model in models) model.toEntity()];
  }

  @override
  Future<void> submitApplication(Map<String, String> fields) =>
      service.submitApplication(fields);

  @override
  Future<List<ShopApplicationEntity>> getMyApplications() async {
    final saved = await service.savedApplications();
    return Future.wait([
      for (final application in saved)
        service
            .applicationStatus(application.uuid)
            .then(
              (status) => ShopApplicationEntity(
                uuid: application.uuid,
                businessName: application.businessName,
                status: status.status,
                reviewNote: status.reviewNote,
              ),
            ),
    ]);
  }
}
