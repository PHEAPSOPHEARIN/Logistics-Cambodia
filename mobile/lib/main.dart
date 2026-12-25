import 'package:flutter/material.dart';

import 'config.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'services/api_client.dart';
import 'services/session.dart';
import 'services/token_store.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final session = Session(ApiClient(apiUrl), const SecureStore());
  runApp(LogisticsApp(session: session, restored: session.restore()));
}

class LogisticsApp extends StatefulWidget {
  const LogisticsApp({
    super.key,
    required this.session,
    required this.restored,
  });

  final Session session;
  final Future<void> restored;

  @override
  State<LogisticsApp> createState() => _LogisticsAppState();
}

class _LogisticsAppState extends State<LogisticsApp> {
  final _navigator = GlobalKey<NavigatorState>();
  String? _signedInAs;

  @override
  void initState() {
    super.initState();
    widget.session.addListener(_onSessionChanged);
  }

  @override
  void dispose() {
    widget.session.removeListener(_onSessionChanged);
    super.dispose();
  }

  // On sign in or out, drop screens stacked above the first one.
  void _onSessionChanged() {
    final uuid = widget.session.user?.uuid;
    if (uuid == _signedInAs) return;
    _signedInAs = uuid;
    _navigator.currentState?.popUntil((route) => route.isFirst);
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Logistics',
      navigatorKey: _navigator,
      theme: ThemeData(
        colorSchemeSeed: Colors.indigo,
        inputDecorationTheme:
            const InputDecorationTheme(border: OutlineInputBorder()),
      ),
      home: FutureBuilder<void>(
        future: widget.restored,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Scaffold(
              body: Center(child: CircularProgressIndicator()),
            );
          }
          return ListenableBuilder(
            listenable: widget.session,
            builder: (context, _) => widget.session.user == null
                ? LoginScreen(session: widget.session)
                : HomeScreen(session: widget.session),
          );
        },
      ),
    );
  }
}
