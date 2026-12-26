/// An application sent from this device. The API has no "my applications" list,
/// so the app remembers them.
class SavedApplicationModel {
  const SavedApplicationModel({required this.uuid, required this.businessName});

  factory SavedApplicationModel.fromJson(Map<String, dynamic> json) =>
      SavedApplicationModel(
        uuid: json['uuid'] as String,
        businessName: json['businessName'] as String,
      );

  final String uuid;
  final String businessName;

  Map<String, dynamic> toJson() => {'uuid': uuid, 'businessName': businessName};
}
