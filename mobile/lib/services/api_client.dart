import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

class ApiException implements Exception {
  const ApiException(this.status, this.message, [this.fieldErrors = const {}]);

  /// 0 when the server could not be reached.
  final int status;
  final String message;
  final Map<String, String> fieldErrors;

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient(this.baseUrl, {http.Client? client})
      : _http = client ?? http.Client();

  final String baseUrl;
  final http.Client _http;

  Future<dynamic> get(String path, {String? token}) =>
      _send('GET', path, token: token);

  Future<dynamic> post(String path, {Object? body, String? token}) =>
      _send('POST', path, body: body, token: token);

  Future<dynamic> _send(
    String method,
    String path, {
    Object? body,
    String? token,
  }) async {
    final request = http.Request(method, Uri.parse('$baseUrl$path'));
    request.headers['Accept'] = 'application/json';
    if (token != null) request.headers['Authorization'] = 'Bearer $token';
    if (body != null) {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode(body);
    }

    final http.Response response;
    try {
      response = await http.Response.fromStream(
        await _http.send(request).timeout(const Duration(seconds: 15)),
      ).timeout(const Duration(seconds: 15));
    } on Exception {
      throw const ApiException(
          0, 'Cannot reach the server. Check your connection.');
    }

    dynamic data;
    if (response.body.isNotEmpty) {
      try {
        data = jsonDecode(utf8.decode(response.bodyBytes));
      } on FormatException {
        data = null;
      }
    }
    if (response.statusCode >= 200 && response.statusCode < 300) return data;
    throw _error(response.statusCode, data);
  }

  ApiException _error(int status, dynamic data) {
    if (status == 429) {
      return const ApiException(
          429, 'Too many attempts. Wait a minute and try again.');
    }
    var message = 'Something went wrong ($status)';
    final fields = <String, String>{};
    if (data is Map) {
      final raw = data['message'];
      if (raw is String) message = raw;
      if (raw is List) message = raw.join('\n');
      final errors = data['errors'];
      if (errors is Map) {
        for (final entry in errors.entries) {
          final value = entry.value;
          fields['${entry.key}'] =
              value is List ? value.join('\n') : '$value';
        }
      }
    }
    return ApiException(status, message, fields);
  }
}
