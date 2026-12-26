import '../../domain/entities/user_entity.dart';

class UserModel {
  const UserModel({
    required this.uuid,
    required this.name,
    required this.role,
    this.phone,
    this.email,
    this.mustChangePassword = false,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
    uuid: json['uuid'] as String,
    name: json['name'] as String,
    role: json['role'] as String,
    phone: json['phone'] as String?,
    email: json['email'] as String?,
    mustChangePassword: json['mustChangePassword'] as bool? ?? false,
  );

  final String uuid;
  final String name;
  final String role;
  final String? phone;
  final String? email;
  final bool mustChangePassword;

  Map<String, dynamic> toJson() => {
    'uuid': uuid,
    'name': name,
    'role': role,
    'phone': phone,
    'email': email,
    'mustChangePassword': mustChangePassword,
  };

  UserEntity toEntity() => UserEntity(
    uuid: uuid,
    name: name,
    role: role,
    phone: phone,
    email: email,
    mustChangePassword: mustChangePassword,
  );
}
