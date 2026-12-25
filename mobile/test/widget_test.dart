import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:logistics_mobile/main.dart';
import 'package:logistics_mobile/services/api_client.dart';
import 'package:logistics_mobile/services/session.dart';

import 'session_test.dart' show MemoryStore;

void main() {
  testWidgets('shows sign in and validates empty fields', (tester) async {
    final session = Session(ApiClient('http://test'), MemoryStore());
    await tester.pumpWidget(
      LogisticsApp(session: session, restored: session.restore()),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
    await tester.pump();

    expect(find.text('Required'), findsNWidgets(2));
  });
}
