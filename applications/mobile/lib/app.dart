import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:easy_localization/easy_localization.dart';
import 'config/theme.dart';
import 'config/routes.dart';
import 'providers/app_providers.dart';
import 'providers/badge_counts_provider.dart';
import 'services/app_icon_service.dart';
import 'services/push_notification_service.dart';

class FiersArtisansApp extends ConsumerStatefulWidget {
  const FiersArtisansApp({super.key});

  @override
  ConsumerState<FiersArtisansApp> createState() => _FiersArtisansAppState();
}

class _FiersArtisansAppState extends ConsumerState<FiersArtisansApp>
    with WidgetsBindingObserver {
  final GlobalKey<ScaffoldMessengerState> _scaffoldMessengerKey =
      GlobalKey<ScaffoldMessengerState>();
  bool? _lastDarkIconValue;
  bool _isForeground = true;

  void _syncHomeIconWithTheme(ThemeMode themeMode, BuildContext context) {
    final systemBrightness = MediaQuery.platformBrightnessOf(context);
    final isDark =
        themeMode == ThemeMode.dark ||
        (themeMode == ThemeMode.system && systemBrightness == Brightness.dark);

    if (_lastDarkIconValue == isDark) {
      return;
    }
    _lastDarkIconValue = isDark;

    WidgetsBinding.instance.addPostFrameCallback((_) {
      AppIconService.syncForTheme(isDark: isDark);
    });
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    PushNotificationService().setAppInForeground(true);
    PushNotificationService().onNotificationTapped = () {
      if (!mounted) return;
      appRouter.push('/notifications');
    };

  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    PushNotificationService().onNotificationTapped = null;
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final isForeground = state == AppLifecycleState.resumed;
    if (_isForeground == isForeground) {
      return;
    }
    _isForeground = isForeground;
    PushNotificationService().setAppInForeground(isForeground);
    if (isForeground) {
      ref.read(badgeCountsProvider.notifier).refresh();
    }
  }

  @override
  Widget build(BuildContext context) {
    final themeMode = ref.watch(themeProvider);
    _syncHomeIconWithTheme(themeMode, context);

    return MaterialApp.router(
      scaffoldMessengerKey: _scaffoldMessengerKey,
      title: 'Fiers Artisans',
      debugShowCheckedModeBanner: false,
      // Theme
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: themeMode,
      // i18n
      localizationsDelegates: context.localizationDelegates,
      supportedLocales: context.supportedLocales,
      locale: context.locale,
      // Routing
      routerConfig: appRouter,
    );
  }
}
