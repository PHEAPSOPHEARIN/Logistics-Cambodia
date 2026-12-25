import 'package:flutter/material.dart';

import '../models.dart';
import '../services/session.dart';

class ApplicationsScreen extends StatefulWidget {
  const ApplicationsScreen({super.key, required this.session});

  final Session session;

  @override
  State<ApplicationsScreen> createState() => _ApplicationsScreenState();
}

typedef _Row = (SavedApplication, ApplicationStatus);

class _ApplicationsScreenState extends State<ApplicationsScreen> {
  late Future<List<_Row>> _rows = _load();

  Future<List<_Row>> _load() async {
    final saved = await widget.session.savedApplications();
    return Future.wait([
      for (final a in saved)
        widget.session
            .applicationStatus(a.uuid)
            .then((status) => (a, status)),
    ]);
  }

  Future<void> _reload() async {
    final next = _load();
    setState(() {
      _rows = next;
    });
    // The FutureBuilder shows the error.
    await next.then<void>((_) {}, onError: (_) {});
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('My applications')),
      body: RefreshIndicator(
        onRefresh: _reload,
        child: FutureBuilder<List<_Row>>(
          future: _rows,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const Center(child: CircularProgressIndicator());
            }
            final rows = snapshot.data ?? const <_Row>[];
            return ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(16),
              children: [
                if (snapshot.hasError)
                  Text('${snapshot.error}\nPull down to try again.')
                else if (rows.isEmpty)
                  const Text('No applications sent from this phone yet.'),
                for (final (application, status) in rows)
                  Card(
                    child: ListTile(
                      title: Text(application.businessName),
                      subtitle: status.reviewNote == null
                          ? null
                          : Text(status.reviewNote!),
                      trailing: Chip(label: Text(status.status)),
                    ),
                  ),
              ],
            );
          },
        ),
      ),
    );
  }
}
