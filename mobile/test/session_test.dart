import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:logistics_mobile/services/api_client.dart';
import 'package:logistics_mobile/services/session.dart';
import 'package:logistics_mobile/services/token_store.dart';

class MemoryStore implements Store {
  final values = <String, String>{};

  @override
  Future<String?> read(String key) async => values[key];

  @override
  Future<void> write(String key, String value) async => values[key] = value;

  @override
  Future<void> delete(String key) async => values.remove(key);
}

http.Response _json(Object body, [int status = 200]) =>
    http.Response(jsonEncode(body), status);

Map<String, Object> _session(String token) => {
      'accessToken': token,
      'refreshToken': 'refresh-$token',
      'user': {'uuid': 'u1', 'name': 'Dara', 'role': 'general'},
    };

void main() {
  test('parallel requests with an expired token refresh once', () async {
    var refreshes = 0;
    final client = MockClient((request) async {
      switch (request.url.path) {
        case '/auth/login':
          return _json(_session('old'));
        case '/auth/refresh':
          refreshes++;
          return _json(_session('new'));
        default:
          return request.headers['Authorization'] == 'Bearer new'
              ? _json(<Object>[])
              : _json({'message': 'Unauthorized'}, 401);
      }
    });
    final session =
        Session(ApiClient('http://test', client: client), MemoryStore());
    await session.login('012345678', 'password1');

    await Future.wait([session.provinces(), session.provinces()]);

    expect(refreshes, 1);
  });

  test('a rejected refresh signs the user out', () async {
    final client = MockClient((request) async =>
        request.url.path == '/auth/login'
            ? _json(_session('old'))
            : _json({'message': 'Unauthorized'}, 401));
    final store = MemoryStore();
    final session = Session(ApiClient('http://test', client: client), store);
    await session.login('012345678', 'password1');

    await expectLater(session.provinces(), throwsA(isA<ApiException>()));

    expect(session.user, isNull);
    expect(store.values, isEmpty);
  });
}
