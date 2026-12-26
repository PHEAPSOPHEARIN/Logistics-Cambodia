import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/shop_application_entity.dart';
import '../../providers.dart';

final myApplicationsProvider =
    FutureProvider.autoDispose<List<ShopApplicationEntity>>(
      (ref) => ref.watch(getMyApplicationsUseCaseProvider)(),
    );
