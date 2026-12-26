import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { History, Info, List, Settings as SettingsIcon, Shield } from 'lucide-react';
import { AboutScreen } from './components/AboutScreen';
import { GuardDialog, GuardRequest } from './components/GuardDialog';
import { HomeScreen } from './components/HomeScreen';
import { ListsScreen } from './components/ListsScreen';
import { LogScreen } from './components/LogScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { Reason } from './core/rules';
import { Settings, loadSettings, saveSettings } from './data/settings';
import { LogEntry, Protection } from './state/vpnEngine';
import { ThemeInfo, ThemeMode, applyRolesToDocument, rolesFor } from './theme/tonal';

enum Tab {
  HOME = 'HOME',
  LISTS = 'LISTS',
  LOG = 'LOG',
  SETTINGS = 'SETTINGS',
  ABOUT = 'ABOUT',
}

const TABS: Array<{ id: Tab; label: string; icon: typeof Shield }> = [
  { id: Tab.HOME, label: 'Home', icon: Shield },
  { id: Tab.LISTS, label: 'Lists', icon: List },
  { id: Tab.LOG, label: 'Log', icon: History },
  { id: Tab.SETTINGS, label: 'Settings', icon: SettingsIcon },
  { id: Tab.ABOUT, label: 'About', icon: Info },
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
  const [protection, setProtection] = useState<Protection>(() =>
    loadSettings().autoStart ? Protection.ON : Protection.OFF
  );
  const [log, setLog] = useState<LogEntry[]>([]);
  const [guardRequest, setGuardRequest] = useState<GuardRequest | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const nextLogId = useRef(0);
  const snackTimer = useRef<number | null>(null);
  const systemDark = useSystemDark();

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

  const handleTurnOn = () => {
    setProtection(Protection.STARTING);
    window.setTimeout(() => {
      setProtection(Protection.ON);
    }, 180);
  };

  const handleTurnOff = () => {
    guardRun(() => setProtection(Protection.OFF));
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
      }));
    },
    [updateSettings]
  );

  const activeTabDef = TABS.find((t) => t.id === tab) ?? TABS[0];
  const headerTitle = tab === Tab.HOME ? 'BlockMate' : activeTabDef.label;

  return (
    <div
      className="min-h-full flex flex-col md:flex-row"
      style={{
        backgroundColor: 'var(--bm-surface)',
        color: 'var(--bm-on-surface)',
      }}
    >
      {/* Desktop navigation rail */}
      <aside
        className="hidden md:flex md:flex-col md:w-24 lg:w-56 shrink-0 md:sticky md:top-0 md:h-screen py-6 px-2 lg:px-3"
        style={{
          backgroundColor: 'var(--bm-low)',
          borderRight: theme.amoled
            ? '1px solid var(--bm-outline-variant)'
            : '1px solid transparent',
        }}
      >
        <div
          className="px-2 lg:px-3 pb-6 text-[20px] font-semibold tracking-tight whitespace-nowrap"
          style={{ color: 'var(--bm-on-surface)' }}
        >
          <span className="hidden lg:inline">BlockMate</span>
          <span className="lg:hidden block text-center">BM</span>
        </div>
        <nav className="flex flex-col gap-1.5" aria-label="Main navigation">
          {TABS.map((item) => {
            const Icon = item.icon;
            const selected = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="flex flex-col lg:flex-row items-center lg:gap-3 px-2 lg:px-4 py-2.5 lg:py-3 rounded-full whitespace-nowrap shrink-0 transition-colors"
                style={{
                  backgroundColor: selected
                    ? 'var(--bm-secondary-container)'
                    : 'transparent',
                  color: selected
                    ? 'var(--bm-on-secondary-container)'
                    : 'var(--bm-on-surface-variant)',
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

      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="sticky top-0 z-20 h-14 md:h-16 px-4 md:px-8 flex items-center"
          style={{
            backgroundColor: 'var(--bm-surface)',
            borderBottom: theme.amoled
              ? '1px solid var(--bm-outline-variant)'
              : 'none',
          }}
        >
          <h1
            className="text-[22px] font-medium tracking-tight whitespace-nowrap shrink-0"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            {headerTitle}
          </h1>
        </header>

        <main className="flex-1 w-full max-w-3xl mx-auto px-4 md:px-8 pt-2 pb-24 md:pb-10">
          {tab === Tab.HOME && (
            <HomeScreen
              settings={settings}
              protection={protection}
              amoled={theme.amoled}
              onTurnOn={handleTurnOn}
              onTurnOff={handleTurnOff}
              onToggleRule={handleToggleRule}
            />
          )}
          {tab === Tab.LISTS && (
            <ListsScreen
              settings={settings}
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
              onClearLog={() => setLog([])}
              onBlocked={handleBlocked}
              onMessage={showMessage}
            />
          )}
          {tab === Tab.SETTINGS && (
            <SettingsScreen
              settings={settings}
              amoled={theme.amoled}
              onUpdateSettings={updateSettings}
              onGuard={guardRun}
              onMessage={showMessage}
            />
          )}
          {tab === Tab.ABOUT && <AboutScreen theme={theme} />}
        </main>
      </div>

      {/* Mobile bottom navigation bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 grid grid-cols-5 items-center px-1"
        aria-label="Main navigation"
        style={{
          backgroundColor: 'var(--bm-container)',
          borderTop: theme.amoled
            ? '1px solid var(--bm-outline-variant)'
            : '1px solid transparent',
        }}
      >
        {TABS.map((item) => {
          const Icon = item.icon;
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="flex flex-col items-center justify-center h-full min-h-[44px] whitespace-nowrap shrink-0"
              style={{
                color: selected
                  ? 'var(--bm-on-surface)'
                  : 'var(--bm-on-surface-variant)',
              }}
            >
              <span
                className="w-14 h-7 rounded-full flex items-center justify-center transition-colors"
                style={{
                  backgroundColor: selected
                    ? 'var(--bm-secondary-container)'
                    : 'transparent',
                  color: selected
                    ? 'var(--bm-on-secondary-container)'
                    : 'var(--bm-on-surface-variant)',
                }}
              >
                <Icon size={20} strokeWidth={selected ? 2.25 : 1.75} aria-hidden="true" />
              </span>
              <span className="text-[11px] font-medium mt-0.5 leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Snackbar */}
      {snackbar && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-4 right-4 bottom-20 md:left-auto md:right-8 md:bottom-6 z-40 max-w-md mx-auto md:mx-0 px-4 py-3 rounded-xl shadow-lg text-[14px]"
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
    </div>
  );
}

export default App;
