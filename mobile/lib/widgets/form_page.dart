import 'package:flutter/material.dart';

import '../services/api_client.dart';

String? requiredField(String? value) =>
    (value == null || value.trim().isEmpty) ? 'Required' : null;

/// A scrolling form with a submit button that shows progress and API errors.
class FormPage extends StatefulWidget {
  const FormPage({
    super.key,
    required this.title,
    required this.submitLabel,
    required this.onSubmit,
    required this.fields,
    this.footer,
  });

  final String title;
  final String submitLabel;
  final Future<void> Function() onSubmit;

  /// Builds the inputs, given the server's errors by field name.
  final List<Widget> Function(Map<String, String> errors) fields;
  final Widget? footer;

  @override
  State<FormPage> createState() => _FormPageState();
}

class _FormPageState extends State<FormPage> {
  final _form = GlobalKey<FormState>();
  Map<String, String> _errors = const {};
  String? _message;
  bool _busy = false;

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _message = null;
      _errors = const {};
    });
    try {
      await widget.onSubmit();
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _errors = error.fieldErrors;
        _message = error.message;
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.title)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Form(
            key: _form,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final field in widget.fields(_errors)) ...[
                  field,
                  const SizedBox(height: 12),
                ],
                if (_message != null) ...[
                  Text(
                    _message!,
                    style:
                        TextStyle(color: Theme.of(context).colorScheme.error),
                  ),
                  const SizedBox(height: 12),
                ],
                FilledButton(
                  onPressed: _busy ? null : _submit,
                  child: _busy
                      ? const SizedBox.square(
                          dimension: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : Text(widget.submitLabel),
                ),
                if (widget.footer != null) widget.footer!,
              ],
            ),
          ),
        ),
      ),
    );
  }
}
