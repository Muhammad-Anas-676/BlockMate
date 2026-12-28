import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import {
  ArrowLeft,
  History,
  Info,
  List,
  Settings as SettingsIcon,
  Shield,
  Smartphone,
} from 'lucide-react';
import { AboutScreen } from './components/AboutScreen';
import { AppIcon } from './components/AppIcon';
import { AppsScreen } from './components/AppsScreen';
import { BlockShieldOverlay } from './components/BlockShieldOverlay';
import { DiagnosticsSheet } from './components/DiagnosticsSheet';
import { DisclosureKind, DisclosureSheet } from './components/DisclosureSheet';
import { GuardDialog, GuardRequest } from './components/GuardDialog';
import { HomeScreen } from './components/HomeScreen';
import { ListsScreen } from './components/ListsScreen';
import { LogScreen } from './components/LogScreen';
import { SecurityScreen } from './components/SecurityScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { SplashScreen } from './components/SplashScreen';
import { AppEntry } from './core/appCatalog';
import {
  DeviceRecommendation,
  MotionTier,
  detectDevice,
} from './core/deviceDetector';
import {
  clearNativeBlockLog,
  getNativeProtectionStatus,
  isNativeAndroid,
  openNativeAccessibilitySettings,
  openNativePrivateDnsSettings,
  startNativeVpn,
  stopNativeVpn,
  syncNativeRules,
} from './core/nativeBridge';
import { Reason, formatClock, inWindow } from './core/rules';
import { Settings, loadSettings, saveSettings } from './data/settings';
import { LogEntry, Protection } from './state/vpnEngine';
import { useTabSwipe } from './hooks/useTabSwipe';
import { ThemeInfo, ThemeMode, applyRolesToDocument, rolesFor } from './theme/tonal';

enum Tab {
  HOME = 'HOME',
  APPS = 'APPS',
  LISTS = 'LISTS',
  LOG = 'LOG',
  SETTINGS = 'SETTINGS',
  SECURITY = 'SECURITY',
  ABOUT = 'ABOUT',
}

const NAV_TABS: Array<{ id: Tab; label: string; icon: typeof Shield }> = [
  { id: Tab.HOME, label: 'Home', icon: Shield },
  { id: Tab.APPS, label: 'Apps', icon: Smartphone },
  { id: Tab.LISTS, label: 'Lists', icon: List },
  { id: Tab.LOG, label: 'Log', icon: History },
  { id: Tab.SETTINGS, label: 'Settings', icon: SettingsIcon },
];

function useSystemDark(): boolean {
  const [dark, setDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return dark;
}

export function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [tab, setTab] = useState<Tab>(Tab.HOME);
  const [slideDir, setSlideDir] = useState<'none' | 'left' | 'right'>('none');
  const [protection, setProtection] = useState<Protection>(() =>
    !isNativeAndroid() && loadSettings().autoStart ? Protection.ON : Protection.OFF
  );
  const [accessibilityEnabled, setAccessibilityEnabled] = useState<boolean | null>(null);
  const [privateDnsMode, setPrivateDnsMode] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [guardRequest, setGuardRequest] = useState<GuardRequest | null>(null);
  const [disclosure, setDisclosure] = useState<{
    kind: DisclosureKind;
    onAgreed: () => void;
  } | null>(null);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [focusedRec, setFocusedRec] = useState<DeviceRecommendation | null>(null);
  const [shieldApp, setShieldApp] = useState<AppEntry | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashDone = useCallback(() => setShowSplash(false), []);

  const nextLogId = useRef(0);
  const seenNativeLogIds = useRef<Set<number>>(new Set());
  const snackTimer = useRef<number | null>(null);
  const autoStartedRef = useRef(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const tabHistoryRef = useRef<Tab[]>([]);
  const tabRef = useRef<Tab>(Tab.HOME);
  const overlayStateRef = useRef({
    guard: false,
    disclosure: false,
    diagnostics: false,
    shield: false,
  });
  const systemDark = useSystemDark();

  tabRef.current = tab;
  overlayStateRef.current = {
    guard: Boolean(guardRequest),
    disclosure: Boolean(disclosure),
    diagnostics: diagnosticsOpen,
    shield: Boolean(shieldApp),
  };

  const diagnostics = useMemo(() => detectDevice(), []);
  const isLiteMotion = diagnostics.motionTier === MotionTier.LITE_MOTION;

  const isSubTab = tab === Tab.ABOUT || tab === Tab.SECURITY;

  const goToTab = useCallback(
    (next: Tab) => {
      if (next === tab) return;
      const history = tabHistoryRef.current;
      if (history[history.length - 1] !== tab) {
        history.push(tab);
        if (history.length > 30) history.shift();
      }
      if (typeof window !== 'undefined' && window.history?.pushState) {
        window.history.pushState({ bmTab: next }, '');
      }
      const nextIsSub = next === Tab.ABOUT || next === Tab.SECURITY;
      const curIsSub = tab === Tab.ABOUT || tab === Tab.SECURITY;
      if (nextIsSub && !curIsSub) {
        setSlideDir('right');
      } else if (curIsSub && !nextIsSub) {
        setSlideDir('left');
      } else {
        const fromIdx = NAV_TABS.findIndex((t) => t.id === tab);
        const toIdx = NAV_TABS.findIndex((t) => t.id === next);
        setSlideDir(toIdx > fromIdx ? 'right' : 'left');
      }
      setTab(next);
    },
    [tab]
  );

  const goBack = useCallback(() => {
    const history = tabHistoryRef.current;
    const prev = history.pop();
    if (prev !== undefined && prev !== tabRef.current) {
      setSlideDir('left');
      setTab(prev);
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        window.history.replaceState({ bmTab: prev }, '');
      }
      return;
    }
    if (tabRef.current === Tab.SECURITY) {
      setSlideDir('left');
      setTab(Tab.SETTINGS);
    } else if (tabRef.current === Tab.ABOUT) {
      setSlideDir('left');
      setTab(Tab.HOME);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.history?.replaceState) {
      window.history.replaceState({ bmTab: tabRef.current }, '');
    }
    const onPopState = () => {
      const overlays = overlayStateRef.current;
      if (overlays.shield) {
        setShieldApp(null);
        return;
      }
      if (overlays.diagnostics) {
        setDiagnosticsOpen(false);
        setFocusedRec(null);
        return;
      }
      if (overlays.disclosure) {
        setDisclosure(null);
        return;
      }
      if (overlays.guard) {
        setGuardRequest(null);
        return;
      }
      const prev = tabHistoryRef.current.pop();
      if (prev !== undefined) {
        setSlideDir('left');
        setTab(prev);
      } else if (tabRef.current === Tab.SECURITY) {
        setSlideDir('left');
        setTab(Tab.SETTINGS);
      } else if (tabRef.current === Tab.ABOUT) {
        setSlideDir('left');
        setTab(Tab.HOME);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [tab]);

  const activeNavIndex =
    tab === Tab.SECURITY
      ? NAV_TABS.findIndex((t) => t.id === Tab.SETTINGS)
      : NAV_TABS.findIndex((t) => t.id === tab);
  const overlayOpen = Boolean(guardRequest || disclosure || diagnosticsOpen || shieldApp);
  const canSwipePrev = isSubTab || activeNavIndex > 0;
  const canSwipeNext = !isSubTab && activeNavIndex >= 0 && activeNavIndex < NAV_TABS.length - 1;

  const handleSwipePrev = useCallback(() => {
    if (isSubTab) {
      goBack();
    } else if (activeNavIndex > 0) {
      goToTab(NAV_TABS[activeNavIndex - 1].id);
    }
  }, [isSubTab, activeNavIndex, goBack, goToTab]);

  const handleSwipeNext = useCallback(() => {
    if (activeNavIndex >= 0 && activeNavIndex < NAV_TABS.length - 1) {
      goToTab(NAV_TABS[activeNavIndex + 1].id);
    }
  }, [activeNavIndex, goToTab]);

  const swipeHandlers = useTabSwipe({
    contentRef: mainRef,
    disabled: overlayOpen,
    canSwipePrev,
    canSwipeNext,
    liteMotion: isLiteMotion,
    onSwipePrev: handleSwipePrev,
    onSwipeNext: handleSwipeNext,
  });

  const handleDockTouchMove = useCallback(
    (e: TouchEvent<HTMLDivElement>) => {
      if (overlayOpen || e.touches.length !== 1) return;
      const dock = dockRef.current;
      if (!dock) return;
      const rect = dock.getBoundingClientRect();
      const relX = e.touches[0].clientX - rect.left;
      const idx = Math.max(
        0,
        Math.min(NAV_TABS.length - 1, Math.floor((relX / rect.width) * NAV_TABS.length))
      );
      const nextTab = NAV_TABS[idx].id;
      if (nextTab !== tab) goToTab(nextTab);
    },
    [overlayOpen, tab, goToTab]
  );

  const updateSettings = useCallback((updater: (prev: Settings) => Settings) => {
    setSettings((prev) => {
      const next = updater(prev);
      saveSettings(next);
      return next;
    });
  }, []);

  const showMessage = useCallback((text: string) => {
    setSnackbar(text);
    if (snackTimer.current !== null) window.clearTimeout(snackTimer.current);
    snackTimer.current = window.setTimeout(() => {
      setSnackbar(null);
      snackTimer.current = null;
    }, 3000);
  }, []);

  const guardRun = useCallback(
    (action: () => void) => {
      if (settings.pinHash.length === 0 && settings.delaySeconds === 0) {
        action();
      } else {
        setGuardRequest({ action });
      }
    },
    [settings.pinHash, settings.delaySeconds]
  );

  const theme = useMemo<ThemeInfo>(() => {
    const dark =
      settings.mode === ThemeMode.LIGHT
        ? false
        : settings.mode === ThemeMode.SYSTEM
          ? systemDark
          : true;
    const amoled = settings.mode === ThemeMode.AMOLED;
    return {
      dark,
      amoled,
      accent: settings.accent,
      roles: rolesFor(settings.accent, dark, amoled),
    };
  }, [settings.mode, settings.accent, systemDark]);

  useEffect(() => {
    applyRolesToDocument(theme.roles, theme.dark);
  }, [theme]);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Keep Android native VPN & Accessibility rule engine synced in real time.
  useEffect(() => {
    if (!isNativeAndroid()) return;
    void syncNativeRules(settings);
  }, [settings]);

  // Poll real Android VPN state, Accessibility state, Private DNS, and live blocked logs.
  useEffect(() => {
    if (!isNativeAndroid()) return;
    let active = true;

    const syncStatus = async () => {
      const status = await getNativeProtectionStatus();
      if (!active || !status) return;

      setAccessibilityEnabled(status.accessibilityEnabled);
      setPrivateDnsMode(status.privateDnsMode);
      setProtection((prev) => {
        if (prev === Protection.STARTING) return prev;
        if (status.vpnRunning) return Protection.ON;
        return prev === Protection.FAILED ? prev : Protection.OFF;
      });

      if (status.recentLogs.length > 0) {
        const fresh: LogEntry[] = [];
        for (const item of status.recentLogs) {
          if (!seenNativeLogIds.current.has(item.id)) {
            seenNativeLogIds.current.add(item.id);
            fresh.push({
              id: 1_000_000 + item.id,
              time: item.time,
              domain: item.domain,
              reason: item.reason,
            });
          }
        }
        if (fresh.length > 0) {
          setLog((prev) => [...fresh, ...prev].slice(0, 200));
        }
      }

      if (status.totalBlocked > 0) {
        setSettings((prev) => {
          if (status.totalBlocked <= prev.totalBlocked) return prev;
          const next: Settings = {
            ...prev,
            totalBlocked: status.totalBlocked,
            statsByReason: { ...status.statsByReason },
          };
          saveSettings(next);
          return next;
        });
      }

      const cur = settingsRef.current;
      if (
        !autoStartedRef.current &&
        cur.autoStart &&
        cur.vpnConsentGiven &&
        status.vpnPrepared &&
        !status.vpnRunning
      ) {
        autoStartedRef.current = true;
        await syncNativeRules(cur);
        const res = await startNativeVpn();
        if (active && res.vpnRunning) {
          setProtection(Protection.ON);
        }
      }
    };

    void syncStatus();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncStatus();
      }
    }, 2000);
    const onVis = () => {
      if (document.visibilityState === 'visible') void syncStatus();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const startProtection = useCallback(async () => {
    setProtection(Protection.STARTING);
    if (isNativeAndroid()) {
      await syncNativeRules(settings);
      const res = await startNativeVpn();
      if (res.started && res.vpnRunning) {
        setProtection(Protection.ON);
        showMessage('Protection ON — local DNS VPN active');
      } else if (res.reason === 'permission_denied') {
        setProtection(Protection.OFF);
        showMessage('Allow the Android VPN request to block websites');
      } else {
        setProtection(Protection.FAILED);
        showMessage('Could not start VPN — disable any other VPN and retry');
      }
      return;
    }
    window.setTimeout(() => {
      setProtection(Protection.ON);
    }, isLiteMotion ? 100 : 480);
  }, [isLiteMotion, settings, showMessage]);

  const handleTurnOn = () => {
    if (!settings.vpnConsentGiven) {
      setDisclosure({
        kind: 'vpn',
        onAgreed: () => {
          updateSettings((prev) => ({ ...prev, vpnConsentGiven: true }));
          void startProtection();
        },
      });
    } else {
      void startProtection();
    }
  };

  const handleTurnOff = () => {
    guardRun(() => {
      if (isNativeAndroid()) {
        void stopNativeVpn().then(() => {
          setProtection(Protection.OFF);
          showMessage('Protection turned OFF');
        });
      } else {
        setProtection(Protection.OFF);
      }
    });
  };

  const handleToggleRule = (
    key: 'blockOwn' | 'blockAdult' | 'blockAds' | 'blockSocial',
    value: boolean
  ) => {
    const save = () => updateSettings((prev) => ({ ...prev, [key]: value }));
    if (value) save();
    else guardRun(save);
  };

  const handleBlocked = useCallback(
    (domain: string, reason: Reason) => {
      const entry: LogEntry = {
        id: nextLogId.current++,
        time: Date.now(),
        domain,
        reason,
      };
      setLog((prev) => [entry, ...prev].slice(0, 200));
      updateSettings((prev) => ({
        ...prev,
        totalBlocked: prev.totalBlocked + 1,
        statsByReason: {
          ...prev.statsByReason,
          [reason]: (prev.statsByReason[reason] || 0) + 1,
        },
      }));
    },
    [updateSettings]
  );

  const handleTriggerShield = (app: AppEntry) => {
    const now = new Date();
    const minute = now.getHours() * 60 + now.getMinutes();
    if (
      settings.scheduleOn &&
      !inWindow(minute, settings.scheduleStart, settings.scheduleEnd)
    ) {
      showMessage(
        `${app.label} allowed outside schedule (${formatClock(settings.scheduleStart)}–${formatClock(settings.scheduleEnd)})`
      );
      return;
    }
    handleBlocked(app.label, Reason.APP);
    setShieldApp(app);
  };

  const headerTitle =
    tab === Tab.HOME
      ? 'BlockMate'
      : tab === Tab.SECURITY
        ? 'PIN & Security'
        : tab === Tab.ABOUT
          ? 'About'
          : (NAV_TABS.find((t) => t.id === tab)?.label ?? 'BlockMate');

  return (
    <div
      className={`relative min-h-screen flex flex-col md:flex-row ${isLiteMotion ? 'bm-lite' : ''}`}
      style={{
        backgroundColor: 'var(--bm-surface)',
        color: 'var(--bm-on-surface)',
      }}
    >
      {/* Zero-blur GPU radial-gradient aurora layers (disabled in AMOLED for pure black) */}
      {!theme.amoled && (
        <div
          aria-hidden="true"
          className="fixed inset-0 overflow-hidden pointer-events-none z-0"
        >
          <div
            className="bm-aurora-blob absolute -top-40 -left-36 w-[560px] h-[560px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, var(--bm-primary) 0%, transparent 68%)',
              opacity: theme.dark ? 0.14 : 0.11,
            }}
          />
          <div
            className="bm-aurora-blob-slow absolute -bottom-44 -right-36 w-[520px] h-[520px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, var(--bm-tertiary) 0%, transparent 68%)',
              opacity: theme.dark ? 0.12 : 0.09,
            }}
          />
        </div>
      )}

      {/* Desktop navigation sidebar */}
      <aside
        className={`hidden md:flex md:flex-col md:w-24 lg:w-60 shrink-0 md:sticky md:top-0 md:h-screen py-6 px-2.5 lg:px-4 z-10 ${
          theme.amoled ? '' : 'backdrop-blur-xl'
        }`}
        style={{
          backgroundColor: theme.amoled
            ? 'var(--bm-surface)'
            : 'color-mix(in srgb, var(--bm-low) 78%, transparent)',
          borderRight: theme.amoled
            ? '1px solid var(--bm-outline-variant)'
            : '1px solid color-mix(in srgb, var(--bm-outline-variant) 40%, transparent)',
        }}
      >
        <div className="px-2 lg:px-2 pb-7 flex items-center justify-center lg:justify-start gap-2.5">
          <AppIcon size={36} />
          <span
            className="hidden lg:inline text-[20px] font-semibold tracking-tight whitespace-nowrap"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            BlockMate
          </span>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Main navigation">
          {NAV_TABS.map((item) => {
            const Icon = item.icon;
            const selected = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToTab(item.id)}
                className="flex flex-col lg:flex-row items-center lg:gap-3 px-2 lg:px-4 py-2.5 lg:py-3 rounded-2xl whitespace-nowrap shrink-0 transition-all duration-200 active:scale-[0.97]"
                style={{
                  backgroundColor: selected
                    ? 'var(--bm-secondary-container)'
                    : 'transparent',
                  color: selected
                    ? 'var(--bm-on-secondary-container)'
                    : 'var(--bm-on-surface-variant)',
                  boxShadow: selected
                    ? '0 4px 14px -8px color-mix(in srgb, var(--bm-primary) 45%, transparent)'
                    : 'none',
                }}
              >
                <Icon size={20} strokeWidth={selected ? 2.25 : 1.75} aria-hidden="true" />
                <span className="text-[11px] lg:text-[14px] font-medium mt-1 lg:mt-0">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <header
          className={`sticky top-0 z-20 h-14 md:h-16 px-4 md:px-8 flex items-center justify-between ${
            theme.amoled ? '' : 'backdrop-blur-md'
          }`}
          style={{
            backgroundColor: theme.amoled
              ? 'var(--bm-surface)'
              : 'color-mix(in srgb, var(--bm-surface) 76%, transparent)',
            borderBottom: theme.amoled
              ? '1px solid var(--bm-outline-variant)'
              : '1px solid color-mix(in srgb, var(--bm-outline-variant) 28%, transparent)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {isSubTab && (
              <button
                type="button"
                aria-label="Back"
                onClick={goBack}
                className="bm-press w-10 h-10 -ml-2 rounded-full flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                style={{ color: 'var(--bm-on-surface)' }}
              >
                <ArrowLeft size={20} />
              </button>
            )}
            {tab === Tab.HOME && <AppIcon size={30} />}
            <h1
              key={headerTitle}
              className="bm-anim-digit text-[22px] font-semibold tracking-tight whitespace-nowrap shrink-0"
              style={{ color: 'var(--bm-on-surface)' }}
            >
              {headerTitle}
            </h1>
          </div>

          {tab !== Tab.ABOUT && (
            <button
              type="button"
              aria-label="About BlockMate"
              onClick={() => goToTab(Tab.ABOUT)}
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 hover:bg-black/5 dark:hover:bg-white/5"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              <Info size={20} />
            </button>
          )}
        </header>

        <div
          className="bm-swipe-zone flex-1 flex flex-col overflow-x-clip"
          {...swipeHandlers}
        >
        <main
          ref={mainRef}
          key={tab}
          className={`${
            slideDir === 'right'
              ? 'bm-slide-from-right'
              : slideDir === 'left'
                ? 'bm-slide-from-left'
                : 'bm-anim-view'
          } flex-1 w-full max-w-4xl mx-auto px-4 md:px-8 pt-4 pb-28 md:pb-12`}
        >
          {tab === Tab.HOME && (
            <HomeScreen
              settings={settings}
              protection={protection}
              amoled={theme.amoled}
              diagnostics={diagnostics}
              onTurnOn={handleTurnOn}
              onTurnOff={handleTurnOff}
              onToggleRule={handleToggleRule}
              privateDnsActive={
                isNativeAndroid() &&
                Boolean(privateDnsMode) &&
                privateDnsMode!.toLowerCase() !== 'off'
              }
              onOpenPrivateDnsSettings={() => void openNativePrivateDnsSettings()}
              onOpenRecommendation={(rec) => {
                setFocusedRec(rec);
                setDiagnosticsOpen(true);
              }}
              onDismissRecommendation={(id) =>
                updateSettings((prev) => ({
                  ...prev,
                  dismissedRecommendations: Array.from(
                    new Set([...prev.dismissedRecommendations, id])
                  ),
                }))
              }
            />
          )}
          {tab === Tab.APPS && (
            <AppsScreen
              settings={settings}
              amoled={theme.amoled}
              onUpdateSettings={updateSettings}
              onGuard={guardRun}
              accessibilityEnabled={accessibilityEnabled}
              onOpenAccessibilitySettings={() => void openNativeAccessibilitySettings()}
              onRequestConsent={(onAgreed) =>
                setDisclosure({
                  kind: 'accessibility',
                  onAgreed: () => {
                    updateSettings((prev) => ({
                      ...prev,
                      accessibilityConsentGiven: true,
                    }));
                    onAgreed();
                    if (isNativeAndroid() && accessibilityEnabled === false) {
                      showMessage('Enable BlockMate in Android Accessibility settings');
                      void openNativeAccessibilitySettings();
                    }
                  },
                })
              }
              onTriggerShield={handleTriggerShield}
              onMessage={showMessage}
            />
          )}
          {tab === Tab.LISTS && (
            <ListsScreen
              settings={settings}
              amoled={theme.amoled}
              onUpdateSettings={updateSettings}
              onGuard={guardRun}
              onMessage={showMessage}
            />
          )}
          {tab === Tab.LOG && (
            <LogScreen
              log={log}
              settings={settings}
              protection={protection}
              amoled={theme.amoled}
              onClearLog={() => {
                seenNativeLogIds.current.clear();
                setLog([]);
                if (isNativeAndroid()) void clearNativeBlockLog();
              }}
              onBlocked={handleBlocked}
              onMessage={showMessage}
            />
          )}
          {tab === Tab.SETTINGS && (
            <SettingsScreen
              settings={settings}
              amoled={theme.amoled}
              diagnostics={diagnostics}
              onUpdateSettings={updateSettings}
              onGuard={guardRun}
              onOpenSecurity={() => goToTab(Tab.SECURITY)}
              onOpenDiagnostics={() => {
                setFocusedRec(null);
                setDiagnosticsOpen(true);
              }}
              onOpenAbout={() => goToTab(Tab.ABOUT)}
              onMessage={showMessage}
            />
          )}
          {tab === Tab.SECURITY && (
            <SecurityScreen
              settings={settings}
              amoled={theme.amoled}
              diagnostics={diagnostics}
              onUpdateSettings={updateSettings}
              onGuard={guardRun}
              onMessage={showMessage}
            />
          )}
          {tab === Tab.ABOUT && <AboutScreen theme={theme} />}
        </main>
        </div>
      </div>

      {/* Floating glass mobile bottom navigation dock with sliding GPU indicator */}
      <nav
        className={`md:hidden fixed bottom-3 left-3 right-3 z-30 h-16 rounded-[24px] px-1.5 shadow-xl ${
          theme.amoled ? '' : 'backdrop-blur-md'
        }`}
        aria-label="Main navigation"
        style={{
          backgroundColor: theme.amoled
            ? 'var(--bm-container)'
            : 'color-mix(in srgb, var(--bm-container) 90%, var(--bm-lowest) 10%)',
          border: '1px solid color-mix(in srgb, var(--bm-outline-variant) 55%, transparent)',
        }}
      >
        <div
          ref={dockRef}
          onTouchMove={handleDockTouchMove}
          className="relative w-full h-full grid grid-cols-5 items-center touch-none"
        >
          {/* GPU sliding pill indicator */}
          {activeNavIndex >= 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-[8px] left-0 w-1/5 h-7 flex items-center justify-center transition-transform duration-250"
              style={{
                transform: `translate3d(${activeNavIndex * 100}%, 0, 0)`,
                transitionTimingFunction: 'var(--bm-ease-spring)',
                willChange: 'transform',
              }}
            >
              <span
                className="w-12 h-7 rounded-full"
                style={{ backgroundColor: 'var(--bm-secondary-container)' }}
              />
            </span>
          )}

          {NAV_TABS.map((item) => {
            const Icon = item.icon;
            const selected = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToTab(item.id)}
                className="relative z-10 flex flex-col items-center justify-center h-full min-h-[44px] whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-90"
                style={{
                  color: selected
                    ? 'var(--bm-on-secondary-container)'
                    : 'var(--bm-on-surface-variant)',
                }}
              >
                <span className="w-12 h-7 flex items-center justify-center">
                  <Icon
                    size={19}
                    strokeWidth={selected ? 2.3 : 1.75}
                    aria-hidden="true"
                  />
                </span>
                <span
                  className="text-[10.5px] font-medium mt-0.5 leading-none transition-colors duration-150"
                  style={{
                    color: selected
                      ? 'var(--bm-on-surface)'
                      : 'var(--bm-on-surface-variant)',
                  }}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast snackbar */}
      {snackbar && (
        <div
          role="status"
          aria-live="polite"
          className="bm-anim-sheet fixed left-4 right-4 bottom-24 md:left-auto md:right-8 md:bottom-6 z-40 max-w-md mx-auto md:mx-0 px-4 py-3 rounded-2xl shadow-xl text-[14px] font-medium"
          style={{
            backgroundColor: 'var(--bm-inverse-surface)',
            color: 'var(--bm-inverse-on-surface)',
          }}
        >
          {snackbar}
        </div>
      )}

      <GuardDialog
        request={guardRequest}
        settings={settings}
        onUpdateSettings={updateSettings}
        onClose={() => setGuardRequest(null)}
      />

      <DisclosureSheet
        kind={disclosure?.kind ?? null}
        onCancel={() => setDisclosure(null)}
        onAgree={() => {
          const cb = disclosure?.onAgreed;
          setDisclosure(null);
          cb?.();
        }}
      />

      <DiagnosticsSheet
        open={diagnosticsOpen}
        diagnostics={diagnostics}
        focused={focusedRec}
        onClose={() => {
          setDiagnosticsOpen(false);
          setFocusedRec(null);
        }}
      />

      <BlockShieldOverlay
        app={shieldApp}
        reasonText="Blocked by your App Blocker rules."
        onDismiss={() => setShieldApp(null)}
      />

      {showSplash && (
        <SplashScreen liteMotion={isLiteMotion} onDone={handleSplashDone} />
      )}
    </div>
  );
}

export default App;
