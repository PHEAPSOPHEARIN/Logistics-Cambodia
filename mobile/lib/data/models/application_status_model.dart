class ApplicationStatusModel {
  const ApplicationStatusModel({
    required this.uuid,
    required this.status,
    this.reviewNote,
  });

  factory ApplicationStatusModel.fromJson(Map<String, dynamic> json) =>
      ApplicationStatusModel(
        uuid: json['uuid'] as String,
        status: json['status'] as String,
        reviewNote: json['reviewNote'] as String?,
      );

  final String uuid;
  final String status;
  final String? reviewNote;
}
