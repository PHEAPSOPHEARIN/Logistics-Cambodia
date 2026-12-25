import 'package:flutter/material.dart';

import '../models.dart';
import '../services/session.dart';
import '../widgets/form_page.dart';

const _referralSources = {
  'facebook': 'Facebook',
  'tiktok': 'TikTok',
  'referral': 'A friend',
  'walk_in': 'Walk-in',
  'google': 'Google',
  'other': 'Other',
};

class ApplyShopScreen extends StatefulWidget {
  const ApplyShopScreen({super.key, required this.session});

  final Session session;

  @override
  State<ApplyShopScreen> createState() => _ApplyShopScreenState();
}

class _ApplyShopScreenState extends State<ApplyShopScreen> {
  late final _applicant =
      TextEditingController(text: widget.session.user?.name);
  late final _phone = TextEditingController(text: widget.session.user?.phone);
  late final _email = TextEditingController(text: widget.session.user?.email);
  final _business = TextEditingController();
  final _registration = TextEditingController();
  final _address = TextEditingController();
  String? _provinceUuid;
  String? _referralSource;
  late Future<List<Province>> _provinces = widget.session.provinces();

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
    await widget.session.submitApplication(fields);
    if (!mounted) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(const SnackBar(content: Text('Application sent')));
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
      onSubmit: _submit,
      fields: (errors) => [
        _text(_applicant, 'Your name', errors['applicantName'],
            isRequired: true, maxLength: 100),
        _text(_phone, 'Phone', errors['phone'],
            isRequired: true, keyboard: TextInputType.phone),
        _text(_email, 'Email (optional)', errors['email'],
            keyboard: TextInputType.emailAddress),
        _text(_business, 'Business name', errors['businessName'],
            isRequired: true, maxLength: 200),
        _text(_registration, 'Registration number (optional)',
            errors['registrationNumber'],
            maxLength: 100),
        FutureBuilder<List<Province>>(
          future: _provinces,
          builder: (context, snapshot) {
            if (snapshot.hasError) {
              return OutlinedButton(
                onPressed: () => setState(() {
                  _provinces = widget.session.provinces();
                }),
                child: const Text('Could not load provinces. Retry'),
              );
            }
            if (!snapshot.hasData) return const LinearProgressIndicator();
            return DropdownButtonFormField<String>(
              initialValue: _provinceUuid,
              isExpanded: true,
              decoration: InputDecoration(
                labelText: 'Province (optional)',
                errorText: errors['provinceUuid'],
              ),
              items: [
                for (final p in snapshot.data!)
                  DropdownMenuItem(value: p.uuid, child: Text(p.name)),
              ],
              onChanged: (value) => _provinceUuid = value,
            );
          },
        ),
        _text(_address, 'Address (optional)', errors['address'],
            maxLength: 500),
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
