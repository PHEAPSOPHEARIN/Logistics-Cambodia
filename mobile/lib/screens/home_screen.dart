import 'package:flutter/material.dart';

import '../services/session.dart';
import 'applications_screen.dart';
import 'apply_shop_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key, required this.session});

  final Session session;

  void _open(BuildContext context, Widget screen) {
    Navigator.push(context, MaterialPageRoute<void>(builder: (_) => screen));
  }

  @override
  Widget build(BuildContext context) {
    final user = session.user!;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Logistics'),
        actions: [
          IconButton(
            tooltip: 'Sign out',
            icon: const Icon(Icons.logout),
            onPressed: session.logout,
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: const Icon(Icons.person),
              title: Text(user.name),
              subtitle: Text(
                [user.phone, user.email, user.role].nonNulls.join(' · '),
              ),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.storefront),
              title: const Text('Apply to open a shop'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => _open(context, ApplyShopScreen(session: session)),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.fact_check),
              title: const Text('My applications'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => _open(context, ApplicationsScreen(session: session)),
            ),
          ),
        ],
      ),
    );
  }
}
