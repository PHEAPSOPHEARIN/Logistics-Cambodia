class ApiException implements Exception {
  const ApiException(this.status, this.message, [this.fieldErrors = const {}]);

  /// 0 when the server could not be reached.
  final int status;
  final String message;
  final Map<String, String> fieldErrors;

  @override
  String toString() => message;
}
