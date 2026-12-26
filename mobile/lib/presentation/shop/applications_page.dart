import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/shop_application_entity.dart';
import 'applications_controller.dart';

class ApplicationsPage extends ConsumerWidget {
  const ApplicationsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final applications = ref.watch(myApplicationsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('My applications')),
      body: RefreshIndicator(
        // The page shows the error, so the indicator only has to finish.
        onRefresh: () => ref
            .refresh(myApplicationsProvider.future)
            .then<void>((_) {}, onError: (_) {}),
        child: applications.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, _) => _list([Text('$error\nPull down to try again.')]),
          data: (rows) => _list([
            if (rows.isEmpty)
              const Text('No applications sent from this phone yet.'),
            for (final row in rows) _card(row),
          ]),
        ),
      ),
    );
  }

  Widget _list(List<Widget> children) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(16),
      children: children,
    );
  }

  Widget _card(ShopApplicationEntity application) {
    final note = application.reviewNote;
    return Card(
      child: ListTile(
        title: Text(application.businessName),
        subtitle: note == null ? null : Text(note),
        trailing: Chip(label: Text(application.status)),
      ),
    );
  }
}
