import 'dart:async';
import 'dart:convert';

import '../../core/error/api_exception.dart';
import '../models/user_model.dart';
import 'api_service.dart';
import 'token_store.dart';

/// Who is signed in, and the tokens for every call that needs them.
class AuthService {
  AuthService(this._api, this._store);

  final ApiService _api;
  final Store _store;
  final _changes = StreamController<UserModel?>.broadcast(sync: true);

  UserModel? _user;
  String? _accessToken;
  String? _refreshToken;
  Future<void>? _refreshing;

  UserModel? get user => _user;
  Stream<UserModel?> get userChanges => _changes.stream;

  Future<void> restore() async {
    try {
      _accessToken = await _store.read('accessToken');
      _refreshToken = await _store.read('refreshToken');
      final saved = await _store.read('user');
      if (_refreshToken == null || saved == null) return;
      _user = UserModel.fromJson(jsonDecode(saved) as Map<String, dynamic>);
      final me = await authed((token) => _api.get('/auth/me', token: token));
      // Signed out while waiting.
      if (_user == null) return;
      _user = UserModel.fromJson(me as Map<String, dynamic>);
      await _store.write('user', jsonEncode(_user!.toJson()));
    } on ApiException {
      // Offline: keep the saved user. A rejected session is already cleared.
    }
  }

  Future<void> login(String identifier, String password) async {
    await _start(
      await _api.post(
        '/auth/login',
        body: {'identifier': identifier, 'password': password},
      ),
    );
  }

  Future<void> register({
    required String name,
    required String phone,
    required String password,
    String? email,
  }) async {
    await _start(
      await _api.post(
        '/auth/register',
        body: {
          'name': name,
          'phone': phone,
          'password': password,
          if (email != null && email.isNotEmpty) 'email': email,
        },
      ),
    );
  }

  Future<void> logout() async {
    try {
      await authed((token) => _api.post('/auth/logout', token: token));
    } on ApiException {
      // Sign out on this device even if the server cannot be told.
    }
    await _clear();
  }

  /// Runs [call] with the access token, refreshing it once if it has expired.
  Future<dynamic> authed(Future<dynamic> Function(String? token) call) async {
    final used = _accessToken;
    try {
      return await call(used);
    } on ApiException catch (error) {
      if (error.status != 401) rethrow;
      // Another request may have refreshed while this one was in flight.
      if (used == _accessToken) await _refresh();
      return call(_accessToken);
    }
  }

  /// Refresh tokens are single-use, so concurrent callers share one request.
  Future<void> _refresh() =>
      _refreshing ??= _doRefresh().whenComplete(() => _refreshing = null);

  Future<void> _doRefresh() async {
    try {
      await _start(
        await _api.post(
          '/auth/refresh',
          body: {'refreshToken': _refreshToken ?? ''},
        ),
      );
    } on ApiException catch (error) {
      if (error.status == 401) await _clear();
      rethrow;
    }
  }

  Future<void> _start(dynamic data) async {
    final json = data as Map<String, dynamic>;
    _accessToken = json['accessToken'] as String;
    _refreshToken = json['refreshToken'] as String;
    _user = UserModel.fromJson(json['user'] as Map<String, dynamic>);
    await _store.write('accessToken', _accessToken!);
    await _store.write('refreshToken', _refreshToken!);
    await _store.write('user', jsonEncode(_user!.toJson()));
    _changes.add(_user);
  }

  Future<void> _clear() async {
    _accessToken = null;
    _refreshToken = null;
    _user = null;
    await _store.delete('accessToken');
    await _store.delete('refreshToken');
    await _store.delete('user');
    _changes.add(null);
  }
}
