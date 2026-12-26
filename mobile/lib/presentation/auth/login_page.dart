import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/utils/validators.dart';
import '../../widgets/form_page.dart';
import 'login_controller.dart';
import 'register_page.dart';

class LoginPage extends ConsumerStatefulWidget {
  const LoginPage({super.key});

  @override
  ConsumerState<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends ConsumerState<LoginPage> {
  final _identifier = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    _identifier.dispose();
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FormPage(
      title: 'Logistics',
      submitLabel: 'Sign in',
      state: ref.watch(loginControllerProvider),
      onSubmit: () => ref
          .read(loginControllerProvider.notifier)
          .login(_identifier.text.trim(), _password.text),
      fields: (errors) => [
        TextFormField(
          controller: _identifier,
          validator: requiredField,
          keyboardType: TextInputType.emailAddress,
          decoration: InputDecoration(
            labelText: 'Phone or email',
            errorText: errors['identifier'],
          ),
        ),
        TextFormField(
          controller: _password,
          validator: requiredField,
          obscureText: true,
          decoration: InputDecoration(
            labelText: 'Password',
            errorText: errors['password'],
          ),
        ),
      ],
      footer: TextButton(
        onPressed: () => Navigator.push(
          context,
          MaterialPageRoute<void>(builder: (_) => const RegisterPage()),
        ),
        child: const Text('Create an account'),
      ),
    );
  }
}
