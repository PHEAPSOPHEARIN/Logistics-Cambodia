import '../entities/province_entity.dart';
import '../repositories/shop_repository.dart';

class GetProvincesUseCase {
  GetProvincesUseCase(this.repository);

  final ShopRepository repository;

  Future<List<ProvinceEntity>> call() => repository.getProvinces();
}
