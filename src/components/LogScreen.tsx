import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { DomainSet } from '../core/domainSet';
import { REASON_LABELS } from '../core/rules';
import { Settings } from '../data/settings';
import { LogEntry, Protection, lookupDomain } from '../state/vpnEngine';

interface LogScreenProps {
  log: LogEntry[];
  settings: Settings;
  protection: Protection;
  onClearLog: () => void;
  onBlocked: (domain: string, reason: LogEntry['reason']) => void;
  onMessage: (text: string) => void;
}

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function LogScreen({
  log,
  settings,
  protection,
  onClearLog,
  onBlocked,
  onMessage,
}: LogScreenProps) {
  const [query, setQuery] = useState('');
  const [checking, setChecking] = useState(false);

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
      onMessage(`Blocked ${result.domain} (${REASON_LABELS[result.reason]})`);
    } else if (result.error) {
      onMessage(result.error);
    } else {
      const addr = result.addresses?.[0];
      onMessage(addr ? `Allowed ${result.domain} (${addr})` : `Allowed ${result.domain}`);
    }
  };

  return (
    <div className="flex flex-col">
      <form className="flex items-end gap-2 mb-3" onSubmit={handleCheck}>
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

      {log.length === 0 ? (
        <p
          className="py-4 text-[14px] leading-relaxed"
          style={{ color: 'var(--bm-on-surface-variant)' }}
        >
          Nothing blocked in this session. The log is kept in memory only.
        </p>
      ) : (
        <div className="flex flex-col">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClearLog}
              className="px-3 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
              style={{ color: 'var(--bm-primary)' }}
            >
              Clear log
            </button>
          </div>
          <ul>
            {log.map((entry) => (
              <li
                key={entry.id}
                className="py-3 min-h-[60px] flex flex-col justify-center"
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
        </div>
      )}
    </div>
  );
}
