import '../entities/province_entity.dart';
import '../entities/shop_application_entity.dart';

abstract class ShopRepository {
  Future<List<ProvinceEntity>> getProvinces();
  Future<void> submitApplication(Map<String, String> fields);
  Future<List<ShopApplicationEntity>> getMyApplications();
}
