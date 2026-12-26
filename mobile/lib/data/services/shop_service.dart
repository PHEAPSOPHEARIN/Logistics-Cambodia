import 'dart:convert';

import '../models/application_status_model.dart';
import '../models/province_model.dart';
import '../models/saved_application_model.dart';
import 'api_service.dart';
import 'auth_service.dart';
import 'token_store.dart';

class ShopService {
  ShopService(this._api, this._auth, this._store);

  final ApiService _api;
  final AuthService _auth;
  final Store _store;

  Future<List<ProvinceModel>> provinces() async {
    final data = await _auth.authed(
      (token) => _api.get('/provinces', token: token),
    );
    return [
      for (final item in data as List)
        ProvinceModel.fromJson(item as Map<String, dynamic>),
    ];
  }

  Future<void> submitApplication(Map<String, String> fields) async {
    final data =
        await _auth.authed(
              (token) =>
                  _api.post('/shop-applications', body: fields, token: token),
            )
            as Map<String, dynamic>;
    final saved = await savedApplications()
      ..insert(0, SavedApplicationModel.fromJson(data));
    await _store.write(
      _applicationsKey,
      jsonEncode([for (final a in saved) a.toJson()]),
    );
  }

  Future<List<SavedApplicationModel>> savedApplications() async {
    final raw = await _store.read(_applicationsKey);
    if (raw == null) return [];
    return [
      for (final item in jsonDecode(raw) as List)
        SavedApplicationModel.fromJson(item as Map<String, dynamic>),
    ];
  }

  Future<ApplicationStatusModel> applicationStatus(String uuid) async {
    final data = await _auth.authed(
      (token) => _api.get('/shop-applications/$uuid/status', token: token),
    );
    return ApplicationStatusModel.fromJson(data as Map<String, dynamic>);
  }

  // Per account, and kept after logout.
  String get _applicationsKey => 'applications.${_auth.user?.uuid}';
}
