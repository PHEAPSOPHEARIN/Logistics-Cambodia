import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Loading and error state of a page's submit action.
abstract class ActionController extends StateNotifier<AsyncValue<void>> {
  ActionController() : super(const AsyncValue.data(null));

  /// True when [action] succeeded.
  Future<bool> run(Future<void> Function() action) async {
    state = const AsyncValue.loading();
    final result = await AsyncValue.guard(action);
    // The page may be gone already, e.g. after a successful sign in.
    if (mounted) state = result;
    return !result.hasError;
  }
}
