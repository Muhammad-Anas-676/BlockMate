import { ThemeInfo } from '../theme/tonal';
import { SectionCard } from './Common';
import { SignatureCard } from './Signature';

interface AboutScreenProps {
  theme: ThemeInfo;
}

export function AboutScreen({ theme }: AboutScreenProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      <h2
        className="text-[22px] font-medium"
        style={{ color: 'var(--bm-on-surface)' }}
      >
        BlockMate 1.0
      </h2>
      <SignatureCard theme={theme} />
      <SectionCard amoled={theme.amoled}>
        <div className="p-4 flex flex-col gap-2">
          <h3
            className="text-[16px] font-medium"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            Privacy
          </h3>
          <p
            className="text-[14px] leading-relaxed"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            Website lookups that are not blocked are sent encrypted to Cloudflare
            DNS. The app has no accounts, analytics or server of its own.
          </p>
          <h3
            className="mt-2 text-[16px] font-medium"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            Limits
          </h3>
          <p
            className="text-[14px] leading-relaxed"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            Blocks whole websites, not single videos or posts. Apps or browsers
            with their own secure DNS can skip it. In the web version, DNS rules
            and Cloudflare lookups run inside the app rather than intercepting
            device-wide traffic.
          </p>
        </div>
      </SectionCard>
      <p
        className="text-[12px] text-center"
        style={{ color: 'var(--bm-on-surface-variant)' }}
      >
        Ad list: StevenBlack hosts (MIT). Font: Dancing Script (OFL).
      </p>
    </div>
  );
}
