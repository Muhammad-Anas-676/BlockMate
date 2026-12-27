import { memo, useState, type CSSProperties } from 'react';
import { ACCENT_MAP, ThemeInfo, contrast, hexOf, lerpRgb, luminance } from '../theme/tonal';

function legibleOn(color: number, background: number, min = 4.5): number {
  const target = luminance(background) > 0.5 ? 0x000000 : 0xffffff;
  let out = color;
  for (let i = 1; i <= 10 && contrast(out, background) < min; i++) {
    out = lerpRgb(color, target, i / 10);
  }
  return out;
}

interface PhraseSpec {
  lead: string;
  accent: string;
  slotSec: number;
}

const PHRASES: PhraseSpec[] = [
  { lead: 'Made by ', accent: 'Anas', slotSec: 0 },
  { lead: 'Built by ', accent: 'Anas', slotSec: 4 },
];

interface SignatureCardProps {
  theme: ThemeInfo;
}

/**
 * 60fps select-and-retype loop signature card modeled after the user's reference:
 * each character types smoothly with a per-letter caret, the final letter blinks,
 * a translucent highlight sweeps right-to-left to select the phrase, and it retypes
 * smoothly into the next phrase (zero JS timers, zero layout shift).
 */
export const SignatureCard = memo(function SignatureCard({ theme }: SignatureCardProps) {
  const [runId, setRunId] = useState(0);

  const cardBg = theme.amoled ? 0x080809 : theme.dark ? 0x111726 : 0xf1f4fb;
  const border = theme.amoled
    ? 'rgba(255, 255, 255, 0.08)'
    : theme.dark
      ? 'rgba(255, 255, 255, 0.06)'
      : 'rgba(15, 23, 42, 0.08)';

  const accentSeed = ACCENT_MAP[theme.accent].seed;
  const primary = theme.dark ? lerpRgb(accentSeed, 0xffffff, 0.28) : accentSeed;
  const c1 = legibleOn(primary, cardBg);
  const c2 = legibleOn(0xff7a2e, cardBg);
  const soft = legibleOn(theme.dark ? 0xcac4d0 : 0x49454f, cardBg);

  const c1Hex = hexOf(c1);
  const c2Hex = hexOf(c2);
  const softHex = hexOf(soft);

  return (
    <button
      type="button"
      onClick={() => setRunId((n) => n + 1)}
      className="bm-surface-card bm-gpu-isolate bm-press w-full max-w-[380px] rounded-[24px] px-7 py-9 flex flex-col items-center relative overflow-hidden"
      style={{
        backgroundColor: hexOf(cardBg),
        border: `1px solid ${border}`,
        boxShadow: `0 18px 42px -20px ${c1Hex}55`,
      }}
      aria-label="Made by Anas — Built by Anas"
      title="Tap to restart typing loop"
    >
      {/* Pre-baked GPU radial corner glows (zero runtime Gaussian blur) */}
      <div
        aria-hidden="true"
        className="bm-core-breathe absolute -top-20 -right-20 w-56 h-56 rounded-full pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${c1Hex}40 0%, transparent 68%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="bm-core-breathe absolute -bottom-24 -left-16 w-48 h-48 rounded-full pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${c2Hex}28 0%, transparent 70%)`,
          animationDelay: '1.6s',
        }}
      />

      <div
        key={runId}
        className="bm-sar relative z-10 flex flex-col items-center w-full"
        style={
          {
            '--sar-c1': c1Hex,
            '--sar-c2': c2Hex,
            '--sar-soft': softHex,
          } as CSSProperties
        }
      >
        <div className="bm-sar-stage" aria-label="Made by Anas">
          {PHRASES.map((phrase, pIdx) => {
            const chars = [
              ...Array.from(phrase.lead).map((ch) => ({ ch, accent: false })),
              ...Array.from(phrase.accent).map((ch) => ({ ch, accent: true })),
            ];

            return (
              <span
                key={pIdx}
                aria-hidden="true"
                className={pIdx === 0 ? 'bm-sar-phrase' : 'bm-sar-phrase bm-sar-phrase-next'}
                style={{ '--slot': `${phrase.slotSec}s` } as CSSProperties}
              >
                {chars.map((item, i) => (
                  <span
                    key={i}
                    className={`bm-sar-ch${item.accent ? ' bm-sar-ch-accent' : ''}`}
                    style={{ '--i': i } as CSSProperties}
                  >
                    {item.ch === ' ' ? '\u00A0' : item.ch}
                  </span>
                ))}
              </span>
            );
          })}
        </div>

        {/* Glowing accent underline matching BlockMate theme */}
        <div
          aria-hidden="true"
          className="mt-2 rounded-full"
          style={{
            width: 128,
            height: 3.5,
            backgroundImage: `linear-gradient(90deg, ${c1Hex}, ${c2Hex})`,
            boxShadow: `0 0 14px ${c1Hex}88`,
          }}
        />
      </div>
    </button>
  );
});
