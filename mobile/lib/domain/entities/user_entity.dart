class UserEntity {
  const UserEntity({
    required this.uuid,
    required this.name,
    required this.role,
    this.phone,
    this.email,
    this.mustChangePassword = false,
  });

  final String uuid;
  final String name;
  final String role;
  final String? phone;
  final String? email;
  final bool mustChangePassword;
}
