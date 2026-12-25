import 'package:flutter/material.dart';

import '../services/session.dart';
import '../widgets/form_page.dart';
import 'register_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.session});

  final Session session;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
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
      onSubmit: () =>
          widget.session.login(_identifier.text.trim(), _password.text),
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
          MaterialPageRoute<void>(
            builder: (_) => RegisterScreen(session: widget.session),
          ),
        ),
        child: const Text('Create an account'),
      ),
    );
  }
}
