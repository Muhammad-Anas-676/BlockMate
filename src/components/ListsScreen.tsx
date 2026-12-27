import { useMemo, useState } from 'react';
import { Check, Globe, Plus, Search, Trash2 } from 'lucide-react';
import { DomainSet } from '../core/domainSet';
import { Settings } from '../data/settings';

interface ListsScreenProps {
  settings: Settings;
  amoled: boolean;
  onUpdateSettings: (updater: (prev: Settings) => Settings) => void;
  onGuard: (action: () => void) => void;
  onMessage: (text: string) => void;
}

export function ListsScreen({
  settings,
  amoled,
  onUpdateSettings,
  onGuard,
  onMessage,
}: ListsScreenProps) {
  const [allow, setAllow] = useState(false);
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');

  const key = allow ? 'allowList' : 'blockList';
  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...settings[key]]
      .filter((d) => (!q ? true : d.toLowerCase().includes(q)))
      .sort((a, b) => a.localeCompare(b));
  }, [settings, key, search]);

  const add = () => {
    const domain = DomainSet.normalize(input);
    if (!domain) {
      onMessage('Enter a website like example.com');
      return;
    }
    const save = () => {
      onUpdateSettings((prev) => ({
        ...prev,
        [key]: Array.from(new Set([...prev[key], domain])),
      }));
      setInput('');
    };
    if (allow) onGuard(save);
    else save();
  };

  const remove = (domain: string) => {
    const del = () => {
      onUpdateSettings((prev) => ({
        ...prev,
        [key]: prev[key].filter((d) => d !== domain),
      }));
    };
    if (allow) del();
    else onGuard(del);
  };

  return (
    <div className="bm-anim-view flex flex-col gap-3">
      <div
        className="grid grid-cols-2 rounded-full overflow-hidden"
        style={{ border: '1px solid var(--bm-outline)' }}
        role="tablist"
        aria-label="List selector"
      >
        {['Blocked', 'Allowed'].map((label, idx) => {
          const selected = allow === (idx === 1);
          const count = idx === 1 ? settings.allowList.length : settings.blockList.length;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setAllow(idx === 1)}
              className="h-10 px-4 flex items-center justify-center gap-1.5 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor: selected
                  ? 'var(--bm-secondary-container)'
                  : 'transparent',
                color: selected
                  ? 'var(--bm-on-secondary-container)'
                  : 'var(--bm-on-surface)',
                borderRight: idx === 0 ? '1px solid var(--bm-outline)' : undefined,
              }}
            >
              {selected && <Check size={16} aria-hidden="true" />}
              {label} ({count})
            </button>
          );
        })}
      </div>

      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <div className="flex-1 min-w-0">
          <label
            htmlFor="list-domain-input"
            className="block text-[12px] font-medium mb-1"
            style={{ color: 'var(--bm-on-surface-variant)' }}
          >
            {allow ? 'Always allow this site' : 'Block this site'}
          </label>
          <input
            id="list-domain-input"
            type="text"
            inputMode="url"
            placeholder="example.com"
            value={input}
            maxLength={300}
            onChange={(e) => setInput(e.target.value)}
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
          aria-label="Add"
          className="h-12 w-12 rounded-full flex items-center justify-center shrink-0 transition-transform hover:opacity-90 active:scale-95"
          style={{
            backgroundColor: 'var(--bm-primary)',
            color: 'var(--bm-on-primary)',
          }}
        >
          <Plus size={22} />
        </button>
      </form>

      {settings[key].length > 0 && (
        <div className="relative">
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
            placeholder="Search domains"
            aria-label="Search domains"
            className="w-full h-11 rounded-full pl-10 pr-4 text-[14px] outline-none"
            style={{
              backgroundColor: 'var(--bm-container)',
              color: 'var(--bm-on-surface)',
              border: amoled ? '1px solid var(--bm-outline-variant)' : '1px solid transparent',
            }}
          />
        </div>
      )}

      {entries.length === 0 ? (
        <div className="py-10 flex flex-col items-center text-center gap-3">
          <div className="relative flex items-center justify-center w-20 h-20">
            <span
              aria-hidden="true"
              className="bm-orbit-cw absolute inset-0 rounded-full"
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
              <Globe size={26} strokeWidth={1.7} aria-hidden="true" />
            </div>
          </div>
          <p
            className="max-w-xs text-[14px] leading-relaxed"
            style={{ color: 'var(--bm-on-surface-variant)' }}
          >
            {search.trim()
              ? 'No domains match your search.'
              : allow
                ? 'No allowed sites. Add one if something is blocked by mistake.'
                : 'No blocked sites yet. Type a website above and tap +.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y" style={{ borderColor: 'var(--bm-outline-variant)' }}>
          {entries.map((domain) => (
            <li
              key={domain}
              className="bm-anim-view flex items-center justify-between gap-3 py-2 min-h-[56px]"
              style={{ borderBottom: '1px solid var(--bm-outline-variant)' }}
            >
              <span
                className="text-[15px] truncate"
                style={{ color: 'var(--bm-on-surface)' }}
              >
                {domain}
              </span>
              <button
                type="button"
                aria-label={`Remove ${domain}`}
                onClick={() => remove(domain)}
                className="h-11 w-11 rounded-full flex items-center justify-center shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                style={{ color: 'var(--bm-on-surface-variant)' }}
              >
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
