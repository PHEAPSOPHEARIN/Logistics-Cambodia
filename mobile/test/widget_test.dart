import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:logistics_mobile/app.dart';
import 'package:logistics_mobile/data/services/api_service.dart';
import 'package:logistics_mobile/providers.dart';

import 'session_test.dart' show MemoryStore;

Future<void> pumpApp(WidgetTester tester, {http.Client? client}) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        apiServiceProvider.overrideWithValue(
          ApiService('http://test', client: client),
        ),
        storeProvider.overrideWithValue(MemoryStore()),
      ],
      child: const LogisticsApp(),
    ),
  );
  await tester.pumpAndSettle();
}

Future<void> signIn(WidgetTester tester) async {
  await tester.enterText(find.byType(TextFormField).first, '012345678');
  await tester.enterText(find.byType(TextFormField).last, 'password1');
  await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('shows sign in and validates empty fields', (tester) async {
    await pumpApp(tester);

    await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
    await tester.pump();

    expect(find.text('Required'), findsNWidgets(2));
  });

  testWidgets('shows the server error on a failed sign in', (tester) async {
    await pumpApp(
      tester,
      client: MockClient(
        (_) async => http.Response(
          '{"message":"Wrong password","errors":{"password":"Check it"}}',
          400,
        ),
      ),
    );

    await signIn(tester);

    expect(find.text('Wrong password'), findsOneWidget);
    expect(find.text('Check it'), findsOneWidget);
  });

  testWidgets('signs in, then signs out', (tester) async {
    await pumpApp(
      tester,
      client: MockClient(
        (_) async => http.Response(
          '{"accessToken":"a","refreshToken":"r",'
          '"user":{"uuid":"u1","name":"Dara","role":"general"}}',
          200,
        ),
      ),
    );

    await signIn(tester);
    expect(find.text('Dara'), findsOneWidget);

    await tester.tap(find.byTooltip('Sign out'));
    await tester.pumpAndSettle();
    expect(find.widgetWithText(FilledButton, 'Sign in'), findsOneWidget);
  });
}
