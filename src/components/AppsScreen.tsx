import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Lock, Plus, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { AppEntry, COMMON_APPS, isProtectedPackage } from '../core/appCatalog';
import { fetchNativeInstalledApps, isNativeAndroid } from '../core/nativeBridge';
import { Settings } from '../data/settings';
import { FilterChip, SectionCard, SwitchRow } from './Common';

interface AppsScreenProps {
  settings: Settings;
  amoled: boolean;
  onUpdateSettings: (updater: (prev: Settings) => Settings) => void;
  onGuard: (action: () => void) => void;
  onRequestConsent: (onAgreed: () => void) => void;
  onTriggerShield: (app: AppEntry) => void;
  onMessage: (text: string) => void;
  accessibilityEnabled?: boolean | null;
  onOpenAccessibilitySettings?: () => void;
}

const APP_COLORS = ['#0A6CF5', '#7C4DFF', '#009688', '#2E9E4F', '#F4691E', '#E53935', '#E91E63'];

function AppAvatar({ app }: { app: AppEntry }) {
  const [failed, setFailed] = useState(false);

  if (app.icon && !failed) {
    return (
      <img
        src={app.icon}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="w-10 h-10 rounded-xl object-contain shrink-0"
      />
    );
  }

  return (
    <div
      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white font-semibold text-[15px]"
      style={{ backgroundColor: app.color }}
      aria-hidden="true"
    >
      {app.label.charAt(0).toUpperCase()}
    </div>
  );
}

export function AppsScreen({
  settings,
  amoled,
  onUpdateSettings,
  onGuard,
  onRequestConsent,
  onTriggerShield,
  onMessage,
  accessibilityEnabled = null,
  onOpenAccessibilitySettings,
}: AppsScreenProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'blocked'>('all');
  const [customPkg, setCustomPkg] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [nativeApps, setNativeApps] = useState<AppEntry[] | null>(null);
  const [loadingApps, setLoadingApps] = useState(() => isNativeAndroid());

  const loadInstalledApps = useCallback(
    async (manual: boolean) => {
      if (manual) setLoadingApps(true);
      const apps = await fetchNativeInstalledApps();
      setLoadingApps(false);
      if (apps && apps.length > 0) {
        setNativeApps(apps);
        if (manual) {
          onMessage(`Loaded ${apps.length} installed apps from device`);
        }
      } else if (manual) {
        onMessage(
          isNativeAndroid()
            ? 'Could not read installed apps on this device'
            : 'Showing app catalog in browser — install the APK for live device apps'
        );
      }
    },
    [onMessage]
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      const apps = await fetchNativeInstalledApps();
      if (!active) return;
      if (apps && apps.length > 0) {
        setNativeApps(apps);
      }
      setLoadingApps(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const allApps = useMemo(() => {
    const baseList = nativeApps && nativeApps.length > 0 ? nativeApps : COMMON_APPS;
    const merged = [...baseList, ...settings.customApps];
    const seen = new Set<string>();
    return merged.filter((app) => {
      const k = app.packageName.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [nativeApps, settings.customApps]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allApps.filter((app) => {
      const isBlocked = settings.blockedApps.includes(app.packageName);
      if (filter === 'blocked' && !isBlocked) return false;
      if (!q) return true;
      return (
        app.label.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [allApps, search, filter, settings.blockedApps]);

  const toggleMaster = (next: boolean) => {
    if (next) {
      const enable = () => onUpdateSettings((prev) => ({ ...prev, appBlockerOn: true }));
      if (!settings.accessibilityConsentGiven) onRequestConsent(enable);
      else enable();
    } else {
      onGuard(() => onUpdateSettings((prev) => ({ ...prev, appBlockerOn: false })));
    }
  };

  const toggleApp = (app: AppEntry, next: boolean) => {
    if (app.protected || isProtectedPackage(app.packageName)) {
      onMessage('Critical system apps cannot be blocked');
      return;
    }
    if (next) {
      onUpdateSettings((prev) => ({
        ...prev,
        blockedApps: Array.from(new Set([...prev.blockedApps, app.packageName])),
      }));
    } else {
      onGuard(() =>
        onUpdateSettings((prev) => ({
          ...prev,
          blockedApps: prev.blockedApps.filter((p) => p !== app.packageName),
        }))
      );
    }
  };

  const addCustomApp = (e: FormEvent) => {
    e.preventDefault();
    const pkg = customPkg.trim().toLowerCase();
    if (!/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/.test(pkg)) {
      onMessage('Enter a valid package like com.example.app');
      return;
    }
    if (isProtectedPackage(pkg)) {
      onMessage('Critical system and emergency packages cannot be blocked');
      return;
    }
    const label = customLabel.trim() || pkg.split('.').slice(-1)[0];
    const color = APP_COLORS[settings.customApps.length % APP_COLORS.length];
    const newEntry: AppEntry = {
      packageName: pkg,
      label: label.charAt(0).toUpperCase() + label.slice(1),
      category: 'Other',
      color,
    };
    onUpdateSettings((prev) => ({
      ...prev,
      customApps: [
        ...prev.customApps.filter((a) => a.packageName !== pkg),
        newEntry,
      ],
      blockedApps: Array.from(new Set([...prev.blockedApps, pkg])),
    }));
    setCustomPkg('');
    setCustomLabel('');
    onMessage(`Added ${newEntry.label}`);
  };

  const sourceSummary = nativeApps
    ? `${nativeApps.length} installed apps on device`
    : 'Catalog preview in browser';

  return (
    <div className="bm-anim-view flex flex-col gap-4">
      <SectionCard amoled={amoled}>
        <SwitchRow
          title="App Blocker"
          subtitle={
            settings.appBlockerOn
              ? `${settings.blockedApps.length} blocked · ${sourceSummary}`
              : `Off · ${sourceSummary}`
          }
          checked={settings.appBlockerOn}
          onChange={toggleMaster}
        />
        {isNativeAndroid() && accessibilityEnabled === false && (
          <div
            className="mx-4 mb-4 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-[13px]"
            style={{
              backgroundColor: 'var(--bm-error-container)',
              color: 'var(--bm-on-error-container)',
            }}
          >
            <div className="leading-snug">
              <strong className="font-semibold">Accessibility is OFF.</strong> Enable
              BlockMate in Android Accessibility settings so blocked apps are intercepted in
              real time.
            </div>
            {onOpenAccessibilitySettings && (
              <button
                type="button"
                onClick={onOpenAccessibilitySettings}
                className="px-4 h-9 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 self-start sm:self-center"
                style={{
                  backgroundColor: 'var(--bm-error)',
                  color: 'var(--bm-on-error)',
                }}
              >
                Open settings
              </button>
            )}
          </div>
        )}
      </SectionCard>

      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--bm-on-surface-variant)' }}
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search apps or package name"
            aria-label="Search apps"
            className="w-full h-11 rounded-full pl-10 pr-4 text-[14px] outline-none"
            style={{
              backgroundColor: 'var(--bm-container)',
              color: 'var(--bm-on-surface)',
              border: amoled ? '1px solid var(--bm-outline-variant)' : '1px solid transparent',
            }}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <FilterChip
            label={`All (${allApps.length})`}
            selected={filter === 'all'}
            onClick={() => setFilter('all')}
          />
          <FilterChip
            label={`Blocked (${settings.blockedApps.length})`}
            selected={filter === 'blocked'}
            onClick={() => setFilter('blocked')}
          />
          <button
            type="button"
            onClick={() => void loadInstalledApps(true)}
            disabled={loadingApps}
            aria-label="Refresh installed apps"
            title="Refresh installed apps"
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-opacity hover:opacity-85 disabled:opacity-50"
            style={{
              backgroundColor: 'var(--bm-container)',
              color: 'var(--bm-on-surface)',
              border: '1px solid var(--bm-outline-variant)',
            }}
          >
            <RefreshCw size={16} className={loadingApps ? 'animate-spin' : ''} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Add custom package form */}
      <form
        onSubmit={addCustomApp}
        className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
      >
        <input
          type="text"
          value={customLabel}
          onChange={(e) => setCustomLabel(e.target.value)}
          placeholder="App name (optional)"
          aria-label="Custom app name"
          className="sm:w-40 h-11 rounded-xl px-3.5 text-[14px] outline-none"
          style={{
            backgroundColor: 'transparent',
            color: 'var(--bm-on-surface)',
            border: '1px solid var(--bm-outline)',
          }}
        />
        <div className="flex gap-2 flex-1">
          <input
            type="text"
            value={customPkg}
            onChange={(e) => setCustomPkg(e.target.value)}
            placeholder="com.example.app"
            aria-label="Custom package name"
            className="flex-1 min-w-0 h-11 rounded-xl px-3.5 text-[14px] outline-none"
            style={{
              backgroundColor: 'transparent',
              color: 'var(--bm-on-surface)',
              border: '1px solid var(--bm-outline)',
            }}
          />
          <button
            type="submit"
            aria-label="Add custom app"
            className="h-11 px-4 rounded-full inline-flex items-center gap-1.5 text-[14px] font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--bm-primary)',
              color: 'var(--bm-on-primary)',
            }}
          >
            <Plus size={18} />
            Add
          </button>
        </div>
      </form>

      {loadingApps && !nativeApps ? (
        <div className="py-10 flex flex-col items-center text-center gap-2.5">
          <RefreshCw
            size={28}
            className="animate-spin"
            style={{ color: 'var(--bm-primary)' }}
            aria-hidden="true"
          />
          <p className="text-[14px]" style={{ color: 'var(--bm-on-surface-variant)' }}>
            Scanning installed apps on your device…
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-10 flex flex-col items-center text-center gap-2">
          <ShieldAlert size={40} style={{ color: 'var(--bm-on-surface-variant)' }} />
          <p className="text-[14px]" style={{ color: 'var(--bm-on-surface-variant)' }}>
            {filter === 'blocked'
              ? 'No blocked apps selected yet. Toggle any app to block it.'
              : 'No apps match your search.'}
          </p>
        </div>
      ) : (
        <SectionCard amoled={amoled}>
          <ul className="divide-y" style={{ borderColor: 'var(--bm-outline-variant)' }}>
            {filtered.map((app) => {
              const locked = Boolean(app.protected || isProtectedPackage(app.packageName));
              const blocked = !locked && settings.blockedApps.includes(app.packageName);
              return (
                <li
                  key={app.packageName}
                  className="px-4 py-3 flex items-center justify-between gap-3 min-h-[68px]"
                  style={{ borderBottom: '1px solid var(--bm-outline-variant)' }}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <AppAvatar key={app.icon ?? app.packageName} app={app} />
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-[15px] font-medium truncate"
                        style={{ color: 'var(--bm-on-surface)' }}
                      >
                        {app.label}
                      </div>
                      <div
                        className="text-[12px] truncate"
                        style={{ color: 'var(--bm-on-surface-variant)' }}
                      >
                        {app.category} · {app.packageName}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {blocked && settings.appBlockerOn && (
                      <button
                        type="button"
                        onClick={() => onTriggerShield(app)}
                        className="px-3 h-9 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                        style={{
                          color: 'var(--bm-primary)',
                          border: '1px solid var(--bm-outline-variant)',
                        }}
                      >
                        Test shield
                      </button>
                    )}

                    {locked ? (
                      <span
                        className="inline-flex items-center gap-1 text-[12px] font-medium px-2"
                        style={{ color: 'var(--bm-on-surface-variant)' }}
                        title="Critical system package protected from blocking"
                      >
                        <Lock size={14} aria-hidden="true" />
                        Protected
                      </span>
                    ) : (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={blocked}
                        aria-label={`Block ${app.label}`}
                        onClick={() => toggleApp(app, !blocked)}
                        className="relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full transition-colors duration-200"
                        style={{
                          backgroundColor: blocked
                            ? 'var(--bm-primary)'
                            : 'var(--bm-highest)',
                          border: blocked
                            ? '2px solid var(--bm-primary)'
                            : '2px solid var(--bm-outline)',
                        }}
                      >
                        <span
                          className="bm-switch-thumb inline-block"
                          style={{
                            backgroundColor: blocked
                              ? 'var(--bm-on-primary)'
                              : 'var(--bm-outline)',
                            transform: blocked
                              ? 'translate3d(22px, 0, 0) scale(1)'
                              : 'translate3d(2px, 0, 0) scale(0.68)',
                          }}
                        />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      )}
    </div>
  );
}
