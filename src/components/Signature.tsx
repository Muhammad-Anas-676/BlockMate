import { ACCENT_MAP, ThemeInfo, contrast, hexOf, lerpRgb, luminance } from '../theme/tonal';

function legibleOn(color: number, background: number, min = 4.5): number {
  const target = luminance(background) > 0.5 ? 0x000000 : 0xffffff;
  let out = color;
  for (let i = 1; i <= 10 && contrast(out, background) < min; i++) {
    out = lerpRgb(color, target, i / 10);
  }
  return out;
}

interface SignatureCardProps {
  theme: ThemeInfo;
}

/** Ported from Signature.kt: same font, sizes, colours and legibleOn() rule. */
export function SignatureCard({ theme }: SignatureCardProps) {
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

  return (
    <div
      className="w-full max-w-[380px] rounded-[22px] px-9 py-8 flex flex-col items-center shadow-md"
      style={{
        backgroundColor: hexOf(cardBg),
        border: `1px solid ${border}`,
      }}
      aria-label="Made by Anas"
    >
      <div className="flex items-end gap-2">
        <span
          className="font-bold leading-none pb-[5px]"
          style={{
            fontFamily: 'var(--font-signature)',
            fontSize: 24,
            color: hexOf(soft),
          }}
        >
          Made by
        </span>
        <span
          className="font-bold leading-none px-1 bg-clip-text text-transparent"
          style={{
            fontFamily: 'var(--font-signature)',
            fontSize: 46,
            backgroundImage: `linear-gradient(135deg, ${c1Hex}, ${c2Hex})`,
          }}
        >
          Anas
        </span>
      </div>
      <div
        className="mt-0.5 rounded-full"
        style={{
          width: 104,
          height: 3,
          backgroundImage: `linear-gradient(90deg, ${c1Hex}, ${c2Hex})`,
          boxShadow: `0 0 12px ${c1Hex}66`,
        }}
      />
    </div>
  );
}
