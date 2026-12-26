import '../../domain/entities/province_entity.dart';

class ProvinceModel {
  const ProvinceModel({required this.uuid, required this.name});

  factory ProvinceModel.fromJson(Map<String, dynamic> json) =>
      ProvinceModel(uuid: json['uuid'] as String, name: json['name'] as String);

  final String uuid;
  final String name;

  ProvinceEntity toEntity() => ProvinceEntity(uuid: uuid, name: name);
}
