class User {
  const User({
    required this.uuid,
    required this.name,
    required this.role,
    this.phone,
    this.email,
    this.mustChangePassword = false,
  });

  factory User.fromJson(Map<String, dynamic> json) => User(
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
}

class Province {
  const Province({required this.uuid, required this.name});

  factory Province.fromJson(Map<String, dynamic> json) =>
      Province(uuid: json['uuid'] as String, name: json['name'] as String);

  final String uuid;
  final String name;
}

class ApplicationStatus {
  const ApplicationStatus({
    required this.uuid,
    required this.status,
    this.reviewNote,
  });

  factory ApplicationStatus.fromJson(Map<String, dynamic> json) =>
      ApplicationStatus(
        uuid: json['uuid'] as String,
        status: json['status'] as String,
        reviewNote: json['reviewNote'] as String?,
      );

  final String uuid;
  final String status;
  final String? reviewNote;
}

/// An application sent from this device. The API has no "my applications" list,
/// so the app remembers them.
class SavedApplication {
  const SavedApplication({required this.uuid, required this.businessName});

  factory SavedApplication.fromJson(Map<String, dynamic> json) =>
      SavedApplication(
        uuid: json['uuid'] as String,
        businessName: json['businessName'] as String,
      );

  final String uuid;
  final String businessName;

  Map<String, dynamic> toJson() => {'uuid': uuid, 'businessName': businessName};
}
