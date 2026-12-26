import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/utils/validators.dart';
import '../../domain/entities/user_entity.dart';
import '../../widgets/form_page.dart';
import '../auth/auth_controller.dart';
import 'apply_shop_controller.dart';

const _referralSources = {
  'facebook': 'Facebook',
  'tiktok': 'TikTok',
  'referral': 'A friend',
  'walk_in': 'Walk-in',
  'google': 'Google',
  'other': 'Other',
};

class ApplyShopPage extends ConsumerStatefulWidget {
  const ApplyShopPage({super.key});

  @override
  ConsumerState<ApplyShopPage> createState() => _ApplyShopPageState();
}

class _ApplyShopPageState extends ConsumerState<ApplyShopPage> {
  late final UserEntity? _user = ref.read(authControllerProvider).valueOrNull;
  late final _applicant = TextEditingController(text: _user?.name);
  late final _phone = TextEditingController(text: _user?.phone);
  late final _email = TextEditingController(text: _user?.email);
  final _business = TextEditingController();
  final _registration = TextEditingController();
  final _address = TextEditingController();
  String? _provinceUuid;
  String? _referralSource;

  @override
  void dispose() {
    for (final c in [
      _applicant,
      _phone,
      _email,
      _business,
      _registration,
      _address,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    final fields = {
      'applicantName': _applicant.text.trim(),
      'phone': _phone.text.trim(),
      'businessName': _business.text.trim(),
      'email': _email.text.trim(),
      'registrationNumber': _registration.text.trim(),
      'address': _address.text.trim(),
      'provinceUuid': _provinceUuid ?? '',
      'referralSource': _referralSource ?? '',
    }..removeWhere((_, value) => value.isEmpty);
    final sent = await ref
        .read(applyShopControllerProvider.notifier)
        .submit(fields);
    if (!sent || !mounted) return;
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(const SnackBar(content: Text('Application sent')));
    Navigator.pop(context);
  }

  Widget _text(
    TextEditingController controller,
    String label,
    String? error, {
    bool isRequired = false,
    int? maxLength,
    TextInputType? keyboard,
  }) {
    return TextFormField(
      controller: controller,
      validator: isRequired ? requiredField : null,
      maxLength: maxLength,
      keyboardType: keyboard,
      decoration: InputDecoration(labelText: label, errorText: error),
    );
  }

  @override
  Widget build(BuildContext context) {
    return FormPage(
      title: 'Open a shop',
      submitLabel: 'Send application',
      state: ref.watch(applyShopControllerProvider),
      onSubmit: _submit,
      fields: (errors) => [
        _text(
          _applicant,
          'Your name',
          errors['applicantName'],
          isRequired: true,
          maxLength: 100,
        ),
        _text(
          _phone,
          'Phone',
          errors['phone'],
          isRequired: true,
          keyboard: TextInputType.phone,
        ),
        _text(
          _email,
          'Email (optional)',
          errors['email'],
          keyboard: TextInputType.emailAddress,
        ),
        _text(
          _business,
          'Business name',
          errors['businessName'],
          isRequired: true,
          maxLength: 200,
        ),
        _text(
          _registration,
          'Registration number (optional)',
          errors['registrationNumber'],
          maxLength: 100,
        ),
        ref
            .watch(provincesProvider)
            .when(
              loading: () => const LinearProgressIndicator(),
              error: (_, __) => OutlinedButton(
                onPressed: () => ref.invalidate(provincesProvider),
                child: const Text('Could not load provinces. Retry'),
              ),
              data: (provinces) => DropdownButtonFormField<String>(
                initialValue: _provinceUuid,
                isExpanded: true,
                decoration: InputDecoration(
                  labelText: 'Province (optional)',
                  errorText: errors['provinceUuid'],
                ),
                items: [
                  for (final p in provinces)
                    DropdownMenuItem(value: p.uuid, child: Text(p.name)),
                ],
                onChanged: (value) => _provinceUuid = value,
              ),
            ),
        _text(
          _address,
          'Address (optional)',
          errors['address'],
          maxLength: 500,
        ),
        DropdownButtonFormField<String>(
          initialValue: _referralSource,
          decoration: InputDecoration(
            labelText: 'How did you hear about us? (optional)',
            errorText: errors['referralSource'],
          ),
          items: [
            for (final entry in _referralSources.entries)
              DropdownMenuItem(value: entry.key, child: Text(entry.value)),
          ],
          onChanged: (value) => _referralSource = value,
        ),
      ],
    );
  }
}
