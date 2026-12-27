import { ShieldCheck, Smartphone } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

export type DisclosureKind = 'vpn' | 'accessibility';

interface DisclosureSheetProps {
  kind: DisclosureKind | null;
  onAgree: () => void;
  onCancel: () => void;
}

/**
 * Prominent in-app disclosure modal shown before activating DNS protection
 * or the Installed App Blocker (matching Android VpnService / AccessibilityService requirements).
 */
export function DisclosureSheet({ kind, onAgree, onCancel }: DisclosureSheetProps) {
  if (!kind) return null;

  const isVpn = kind === 'vpn';

  return (
    <BottomSheet
      open={true}
      onClose={onCancel}
      title={isVpn ? 'Local DNS Protection' : 'App Blocker Disclosure'}
    >
      <div className="flex flex-col gap-3">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{
            backgroundColor: 'var(--bm-primary-container)',
            color: 'var(--bm-on-primary-container)',
          }}
        >
          {isVpn ? <ShieldCheck size={24} /> : <Smartphone size={24} />}
        </div>

        <p
          className="text-[14px] leading-relaxed"
          style={{ color: 'var(--bm-on-surface)' }}
        >
          {isVpn
            ? 'On Android, BlockMate uses a local VPN tunnel strictly to filter website DNS lookups on your device. There is no remote VPN server, and allowed lookups are forwarded encrypted to Cloudflare DNS-over-HTTPS.'
            : 'On Android, BlockMate uses the AccessibilityService API strictly to detect when a blocked app package enters the foreground so it can display the Block Shield. Screen text, passwords, messages, and keystrokes are never read or collected.'}
        </p>

        <ul
          className="text-[13px] leading-relaxed space-y-1.5 pl-4 list-disc"
          style={{ color: 'var(--bm-on-surface-variant)' }}
        >
          <li>All filtering decisions stay strictly on your device.</li>
          <li>No account, analytics, tracking SDK, or remote server is used.</li>
          <li>
            {isVpn
              ? 'Session logs stay in memory only and clear when you close the app.'
              : 'Critical system, settings, and emergency dialer apps are always protected.'}
          </li>
        </ul>
      </div>

      <div className="mt-6 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 h-11 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--bm-primary)' }}
        >
          Not now
        </button>
        <button
          type="button"
          onClick={onAgree}
          className="px-5 h-11 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--bm-primary)',
            color: 'var(--bm-on-primary)',
          }}
        >
          I understand &amp; agree
        </button>
      </div>
    </BottomSheet>
  );
}
