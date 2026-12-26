import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { DomainSet } from '../core/domainSet';
import { Settings } from '../data/settings';

interface ListsScreenProps {
  settings: Settings;
  onUpdateSettings: (updater: (prev: Settings) => Settings) => void;
  onGuard: (action: () => void) => void;
  onMessage: (text: string) => void;
}

export function ListsScreen({
  settings,
  onUpdateSettings,
  onGuard,
  onMessage,
}: ListsScreenProps) {
  const [allow, setAllow] = useState(false);
  const [input, setInput] = useState('');

  const key = allow ? 'allowList' : 'blockList';
  const entries = [...settings[key]].sort((a, b) => a.localeCompare(b));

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
    // Allowing a site weakens protection, so it needs the PIN.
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
    <div className="flex flex-col">
      <div
        className="grid grid-cols-2 rounded-full overflow-hidden"
        style={{ border: '1px solid var(--bm-outline)' }}
        role="tablist"
        aria-label="List selector"
      >
        {['Blocked', 'Allowed'].map((label, idx) => {
          const selected = allow === (idx === 1);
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
              {label}
            </button>
          );
        })}
      </div>

      <form
        className="mt-3 flex items-end gap-2"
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
          className="h-12 w-12 rounded-full flex items-center justify-center shrink-0 transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--bm-primary)',
            color: 'var(--bm-on-primary)',
          }}
        >
          <Plus size={22} />
        </button>
      </form>

      {entries.length === 0 ? (
        <p
          className="py-6 text-[14px] leading-relaxed"
          style={{ color: 'var(--bm-on-surface-variant)' }}
        >
          {allow
            ? 'No allowed sites. Add one if something is blocked by mistake.'
            : 'No blocked sites yet. Type a website above and tap +.'}
        </p>
      ) : (
        <ul
          className="mt-3 divide-y"
          style={{ borderColor: 'var(--bm-outline-variant)' }}
        >
          {entries.map((domain) => (
            <li
              key={domain}
              className="flex items-center justify-between gap-3 py-2 min-h-[56px]"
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
