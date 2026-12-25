import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../models.dart';
import 'api_client.dart';
import 'token_store.dart';

/// Who is signed in, and every call that needs their tokens.
class Session extends ChangeNotifier {
  Session(this._api, this._store);

  final ApiClient _api;
  final Store _store;

  User? _user;
  String? _accessToken;
  String? _refreshToken;
  Future<void>? _refreshing;

  User? get user => _user;

  Future<void> restore() async {
    try {
      _accessToken = await _store.read('accessToken');
      _refreshToken = await _store.read('refreshToken');
      final saved = await _store.read('user');
      if (_refreshToken == null || saved == null) return;
      _user = User.fromJson(jsonDecode(saved) as Map<String, dynamic>);
      final me = await _authed((token) => _api.get('/auth/me', token: token));
      // Signed out while waiting.
      if (_user == null) return;
      _user = User.fromJson(me as Map<String, dynamic>);
      await _store.write('user', jsonEncode(_user!.toJson()));
    } on ApiException {
      // Offline: keep the saved user. A rejected session is already cleared.
    }
  }

  Future<void> login(String identifier, String password) async {
    await _start(await _api.post('/auth/login', body: {
      'identifier': identifier,
      'password': password,
    }));
  }

  Future<void> register({
    required String name,
    required String phone,
    required String password,
    String? email,
  }) async {
    await _start(await _api.post('/auth/register', body: {
      'name': name,
      'phone': phone,
      'password': password,
      if (email != null && email.isNotEmpty) 'email': email,
    }));
  }

  Future<void> logout() async {
    try {
      await _authed((token) => _api.post('/auth/logout', token: token));
    } on ApiException {
      // Sign out on this device even if the server cannot be told.
    }
    await _clear();
  }

  Future<List<Province>> provinces() async {
    final data = await _authed((token) => _api.get('/provinces', token: token));
    return [
      for (final item in data as List)
        Province.fromJson(item as Map<String, dynamic>),
    ];
  }

  Future<void> submitApplication(Map<String, String> fields) async {
    final data = await _authed((token) =>
            _api.post('/shop-applications', body: fields, token: token))
        as Map<String, dynamic>;
    final saved = await savedApplications()
      ..insert(0, SavedApplication.fromJson(data));
    await _store.write(
        _applicationsKey, jsonEncode([for (final a in saved) a.toJson()]));
  }

  Future<List<SavedApplication>> savedApplications() async {
    final raw = await _store.read(_applicationsKey);
    if (raw == null) return [];
    return [
      for (final item in jsonDecode(raw) as List)
        SavedApplication.fromJson(item as Map<String, dynamic>),
    ];
  }

  Future<ApplicationStatus> applicationStatus(String uuid) async {
    final data = await _authed(
        (token) => _api.get('/shop-applications/$uuid/status', token: token));
    return ApplicationStatus.fromJson(data as Map<String, dynamic>);
  }

  // Per account, and kept after logout.
  String get _applicationsKey => 'applications.${_user?.uuid}';

  /// Runs [call] with the access token, refreshing it once if it has expired.
  Future<dynamic> _authed(Future<dynamic> Function(String? token) call) async {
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
      await _start(await _api
          .post('/auth/refresh', body: {'refreshToken': _refreshToken ?? ''}));
    } on ApiException catch (error) {
      if (error.status == 401) await _clear();
      rethrow;
    }
  }

  Future<void> _start(dynamic data) async {
    final json = data as Map<String, dynamic>;
    _accessToken = json['accessToken'] as String;
    _refreshToken = json['refreshToken'] as String;
    _user = User.fromJson(json['user'] as Map<String, dynamic>);
    await _store.write('accessToken', _accessToken!);
    await _store.write('refreshToken', _refreshToken!);
    await _store.write('user', jsonEncode(_user!.toJson()));
    notifyListeners();
  }

  Future<void> _clear() async {
    _accessToken = null;
    _refreshToken = null;
    _user = null;
    await _store.delete('accessToken');
    await _store.delete('refreshToken');
    await _store.delete('user');
    notifyListeners();
  }
}
