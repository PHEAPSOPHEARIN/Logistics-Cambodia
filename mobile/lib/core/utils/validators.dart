String? requiredField(String? value) =>
    (value == null || value.trim().isEmpty) ? 'Required' : null;

String? passwordField(String? value) =>
    (value ?? '').length < 8 ? 'At least 8 characters' : null;
