import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/repositories/notification_repository.dart';
import 'auth_provider.dart';
import 'session_scope_provider.dart';
import '../services/app_icon_service.dart';

class BadgeCountsState {
  final int notificationsUnread;
  final bool isLoading;

  const BadgeCountsState({
    this.notificationsUnread = 0,
    this.isLoading = false,
  });

  int get totalUnread => notificationsUnread;

  BadgeCountsState copyWith({
    int? notificationsUnread,
    bool? isLoading,
  }) {
    return BadgeCountsState(
      notificationsUnread: notificationsUnread ?? this.notificationsUnread,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

final badgeCountsProvider =
    StateNotifierProvider<BadgeCountsNotifier, BadgeCountsState>((ref) {
      ref.watch(sessionEpochProvider);
      final authSnapshot = ref.watch(
        authProvider.select((state) => (state.status, state.user?.id)),
      );
      final status = authSnapshot.$1;
      final userId = authSnapshot.$2;

      return BadgeCountsNotifier(
        bootstrapUserId: status == AuthStatus.authenticated ? userId : null,
      );
    });

class BadgeCountsNotifier extends StateNotifier<BadgeCountsState> {
  final NotificationRepository _notificationRepository =
      NotificationRepository();
  String? _currentUserId;

  BadgeCountsNotifier({String? bootstrapUserId})
    : super(const BadgeCountsState()) {
    if (bootstrapUserId == null || bootstrapUserId.isEmpty) {
      unawaited(_resetSessionState());
      return;
    }

    unawaited(_initialize(bootstrapUserId));
  }

  Future<void> refresh() async {
    if (_currentUserId == null || _currentUserId!.isEmpty) {
      await _resetSessionState();
      return;
    }

    state = state.copyWith(isLoading: true);
    try {
      final counts = await _notificationRepository.getBadgeCounts();
      _applyNotificationCount(counts.notificationsUnread);
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }

  Future<void> _initialize(String preferredUserId) async {
    _currentUserId = preferredUserId;
    await refresh();
  }
  void _applyNotificationCount(int notificationsUnread) {
    state = BadgeCountsState(
      notificationsUnread: notificationsUnread,
      isLoading: false,
    );
    unawaited(AppIconService.syncBadgeCount(state.totalUnread));
  }

  Future<void> _resetSessionState() async {
    _currentUserId = null;
    state = const BadgeCountsState();
    await AppIconService.clearBadgeCount();
  }
}
