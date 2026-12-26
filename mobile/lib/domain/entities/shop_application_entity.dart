class ShopApplicationEntity {
  const ShopApplicationEntity({
    required this.uuid,
    required this.businessName,
    required this.status,
    this.reviewNote,
  });

  final String uuid;
  final String businessName;
  final String status;
  final String? reviewNote;
}
