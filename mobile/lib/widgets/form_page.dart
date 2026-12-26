import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/constants/app_colors.dart';
import '../core/error/api_exception.dart';
import 'primary_button.dart';

/// A scrolling form that shows the progress and errors of its controller.
class FormPage extends StatefulWidget {
  const FormPage({
    super.key,
    required this.title,
    required this.submitLabel,
    required this.state,
    required this.onSubmit,
    required this.fields,
    this.footer,
  });

  final String title;
  final String submitLabel;
  final AsyncValue<void> state;

  /// Called once the inputs are valid.
  final VoidCallback onSubmit;

  /// Builds the inputs, given the server's errors by field name.
  final List<Widget> Function(Map<String, String> errors) fields;
  final Widget? footer;

  @override
  State<FormPage> createState() => _FormPageState();
}

class _FormPageState extends State<FormPage> {
  final _form = GlobalKey<FormState>();

  void _submit() {
    if (widget.state.isLoading || !_form.currentState!.validate()) return;
    widget.onSubmit();
  }

  @override
  Widget build(BuildContext context) {
    final error = widget.state.isLoading ? null : widget.state.error;
    final fieldErrors = error is ApiException
        ? error.fieldErrors
        : const <String, String>{};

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
                for (final field in widget.fields(fieldErrors)) ...[
                  field,
                  const SizedBox(height: 12),
                ],
                if (error != null) ...[
                  Text(
                    '$error',
                    style: const TextStyle(color: AppColors.danger),
                  ),
                  const SizedBox(height: 12),
                ],
                PrimaryButton(
                  onPressed: _submit,
                  isLoading: widget.state.isLoading,
                  child: Text(widget.submitLabel),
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
