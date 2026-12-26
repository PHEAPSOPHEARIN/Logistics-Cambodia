import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/user_entity.dart';
import '../auth/auth_controller.dart';
import '../shop/applications_page.dart';
import '../shop/apply_shop_page.dart';

class HomePage extends ConsumerWidget {
  const HomePage({super.key, required this.user});

  final UserEntity user;

  void _open(BuildContext context, Widget screen) {
    Navigator.push(context, MaterialPageRoute<void>(builder: (_) => screen));
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Logistics'),
        actions: [
          IconButton(
            tooltip: 'Sign out',
            icon: const Icon(Icons.logout),
            onPressed: ref.read(authControllerProvider.notifier).logout,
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
              onTap: () => _open(context, const ApplyShopPage()),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.fact_check),
              title: const Text('My applications'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => _open(context, const ApplicationsPage()),
            ),
          ),
        ],
      ),
    );
  }
}
