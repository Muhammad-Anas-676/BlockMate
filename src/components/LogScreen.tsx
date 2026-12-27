import { useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import { DomainSet } from '../core/domainSet';
import { REASON_LABELS, Reason } from '../core/rules';
import { Settings } from '../data/settings';
import { LogEntry, Protection, lookupDomain } from '../state/vpnEngine';
import { FilterChip } from './Common';

interface LogScreenProps {
  log: LogEntry[];
  settings: Settings;
  protection: Protection;
  amoled: boolean;
  onClearLog: () => void;
  onBlocked: (domain: string, reason: Reason) => void;
  onMessage: (text: string) => void;
}

const LOG_FILTERS: Array<{ id: 'ALL' | Reason; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: Reason.APP, label: 'Apps' },
  { id: Reason.SOCIAL, label: 'Social' },
  { id: Reason.ADS, label: 'Ads' },
  { id: Reason.ADULT, label: 'Adult' },
  { id: Reason.OWN_LIST, label: 'My list' },
];

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function LogScreen({
  log,
  settings,
  protection,
  amoled,
  onClearLog,
  onBlocked,
  onMessage,
}: LogScreenProps) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'ALL' | Reason>('ALL');
  const [checking, setChecking] = useState(false);

  const filteredLog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return log.filter((entry) => {
      if (category !== 'ALL' && entry.reason !== category) return false;
      if (!q) return true;
      return (
        entry.domain.toLowerCase().includes(q) ||
        REASON_LABELS[entry.reason].toLowerCase().includes(q)
      );
    });
  }, [log, search, category]);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (protection !== Protection.ON) {
      onMessage('Turn protection ON to test a lookup');
      return;
    }
    const domain = DomainSet.normalize(query);
    if (!domain) {
      onMessage('Enter a website like example.com');
      return;
    }
    setChecking(true);
    const result = await lookupDomain(domain, settings);
    setChecking(false);
    setQuery('');
    if (result.blocked && result.reason) {
      onBlocked(result.domain, result.reason);
      const cacheTag = result.cached ? ' · cached' : '';
      onMessage(`Blocked ${result.domain} (${REASON_LABELS[result.reason]}${cacheTag})`);
    } else if (result.error) {
      onMessage(result.error);
    } else {
      const addr = result.addresses?.[0];
      const cacheTag = result.cached ? ' · cached' : '';
      onMessage(
        addr
          ? `Allowed ${result.domain} (${addr}${cacheTag})`
          : `Allowed ${result.domain}${cacheTag}`
      );
    }
  };

  return (
    <div className="bm-anim-view flex flex-col gap-3">
      <form className="flex items-end gap-2" onSubmit={handleCheck}>
        <div className="flex-1 min-w-0">
          <label
            htmlFor="dns-check-input"
            className="block text-[12px] font-medium mb-1"
            style={{ color: 'var(--bm-on-surface-variant)' }}
          >
            Test a website lookup
          </label>
          <input
            id="dns-check-input"
            type="text"
            inputMode="url"
            placeholder="example.com"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full h-12 rounded-xl px-4 text-[15px] outline-none"
            style={{
              backgroundColor: 'transparent',
              color: 'var(--bm-on-surface)',
              border: '1px solid var(--bm-outline)',
            }}
          />
        </div>
        <button
          type="submit"
          disabled={checking}
          aria-label="Check domain"
          className="h-12 px-4 rounded-full inline-flex items-center gap-2 text-[14px] font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{
            backgroundColor: 'var(--bm-primary)',
            color: 'var(--bm-on-primary)',
          }}
        >
          <Search size={18} aria-hidden="true" />
          {checking ? 'Checking…' : 'Check'}
        </button>
      </form>

      {/* Filter chips & log search */}
      <div className="flex flex-wrap gap-1.5">
        {LOG_FILTERS.map((f) => (
          <FilterChip
            key={f.id}
            label={f.label}
            selected={category === f.id}
            onClick={() => setCategory(f.id)}
          />
        ))}
      </div>

      {log.length > 0 && (
        <div className="flex items-center gap-2">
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
              placeholder="Filter log"
              aria-label="Filter log"
              className="w-full h-10 rounded-full pl-10 pr-4 text-[14px] outline-none"
              style={{
                backgroundColor: 'var(--bm-container)',
                color: 'var(--bm-on-surface)',
                border: amoled
                  ? '1px solid var(--bm-outline-variant)'
                  : '1px solid transparent',
              }}
            />
          </div>
          <button
            type="button"
            onClick={onClearLog}
            className="px-3 h-10 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--bm-primary)' }}
          >
            Clear log
          </button>
        </div>
      )}

      {filteredLog.length === 0 ? (
        <div className="py-10 flex flex-col items-center text-center gap-3">
          <div className="relative flex items-center justify-center w-20 h-20">
            <span
              aria-hidden="true"
              className="bm-orbit-ccw absolute inset-0 rounded-full"
              style={{
                border: '1.5px dashed var(--bm-outline-variant)',
              }}
            />
            <div
              className="bm-float w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--bm-primary-container)',
                color: 'var(--bm-on-primary-container)',
              }}
            >
              <History size={26} strokeWidth={1.7} aria-hidden="true" />
            </div>
          </div>
          <p
            className="max-w-xs text-[14px] leading-relaxed"
            style={{ color: 'var(--bm-on-surface-variant)' }}
          >
            {log.length === 0
              ? 'Nothing blocked in this session. The log is kept in memory only.'
              : 'No events match this filter.'}
          </p>
        </div>
      ) : (
        <ul>
          {filteredLog.map((entry) => (
            <li
              key={entry.id}
              className="bm-anim-view py-3 min-h-[60px] flex flex-col justify-center"
              style={{ borderBottom: '1px solid var(--bm-outline-variant)' }}
            >
              <span
                className="text-[15px] font-medium truncate"
                style={{ color: 'var(--bm-on-surface)' }}
              >
                {entry.domain}
              </span>
              <span
                className="text-[13px] mt-0.5 tabular-nums"
                style={{ color: 'var(--bm-on-surface-variant)' }}
              >
                {REASON_LABELS[entry.reason]} · {formatTime(entry.time)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
