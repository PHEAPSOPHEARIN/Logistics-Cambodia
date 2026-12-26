import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/utils/validators.dart';
import '../../widgets/form_page.dart';
import 'register_controller.dart';

class RegisterPage extends ConsumerStatefulWidget {
  const RegisterPage({super.key});

  @override
  ConsumerState<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends ConsumerState<RegisterPage> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    for (final c in [_name, _phone, _email, _password]) {
      c.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FormPage(
      title: 'Create account',
      submitLabel: 'Register',
      state: ref.watch(registerControllerProvider),
      onSubmit: () => ref
          .read(registerControllerProvider.notifier)
          .register(
            name: _name.text.trim(),
            phone: _phone.text.trim(),
            email: _email.text.trim(),
            password: _password.text,
          ),
      fields: (errors) => [
        TextFormField(
          controller: _name,
          validator: requiredField,
          maxLength: 100,
          decoration: InputDecoration(
            labelText: 'Name',
            errorText: errors['name'],
          ),
        ),
        TextFormField(
          controller: _phone,
          validator: requiredField,
          keyboardType: TextInputType.phone,
          decoration: InputDecoration(
            labelText: 'Phone',
            errorText: errors['phone'],
          ),
        ),
        TextFormField(
          controller: _email,
          keyboardType: TextInputType.emailAddress,
          decoration: InputDecoration(
            labelText: 'Email (optional)',
            errorText: errors['email'],
          ),
        ),
        TextFormField(
          controller: _password,
          obscureText: true,
          validator: passwordField,
          decoration: InputDecoration(
            labelText: 'Password',
            errorText: errors['password'],
          ),
        ),
      ],
    );
  }
}
