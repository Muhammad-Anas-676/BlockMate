// Compact domain set ported from DomainSet.kt using 64-bit FNV-1a hashes (BigInt).

const VALID_DOMAIN =
  /^(?=.{3,253}$)([a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?\.)+[a-z][a-z0-9-]{1,62}$/;

const FNV_OFFSET = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const MASK_64 = 0xffffffffffffffffn;

function fnv1a64(s: string): bigint {
  let h = FNV_OFFSET;
  for (let i = 0; i < s.length; i++) {
    h ^= BigInt(s.charCodeAt(i));
    h = (h * FNV_PRIME) & MASK_64;
  }
  return h;
}

export class DomainSet {
  private readonly hashes: bigint[];

  private constructor(hashes: bigint[]) {
    this.hashes = hashes;
  }

  get size(): number {
    return this.hashes.length;
  }

  private has(target: bigint): boolean {
    let lo = 0;
    let hi = this.hashes.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const val = this.hashes[mid];
      if (val === target) return true;
      if (val < target) lo = mid + 1;
      else hi = mid - 1;
    }
    return false;
  }

  /** True if the domain or any of its parent domains is listed. */
  matches(domain: string): boolean {
    let d = domain.toLowerCase().replace(/\.+$/, '');
    while (d.includes('.')) {
      if (this.has(fnv1a64(d))) return true;
      d = d.slice(d.indexOf('.') + 1);
    }
    return false;
  }

  /** Turns user input such as "https://www.Example.com/page" into "example.com", or null. */
  static normalize(input: string): string | null {
    let s = input.trim().toLowerCase();
    const schemeIdx = s.indexOf('://');
    if (schemeIdx >= 0) s = s.slice(schemeIdx + 3);
    for (const sep of ['/', '?', '#']) {
      const idx = s.indexOf(sep);
      if (idx >= 0) s = s.slice(0, idx);
    }
    const atIdx = s.lastIndexOf('@');
    if (atIdx >= 0) s = s.slice(atIdx + 1);
    const colonIdx = s.indexOf(':');
    if (colonIdx >= 0) s = s.slice(0, colonIdx);
    s = s.replace(/\.+$/, '');
    if (s.startsWith('*.')) s = s.slice(2);
    if (s.startsWith('www.')) s = s.slice(4);
    // Reject non-ASCII whitespace or control chars before checking validity
    if (!s || /\s/.test(s)) return null;
    try {
      // Browser URL constructor punycode-encodes IDNs consistently
      const encoded = new URL(`http://${s}`).hostname;
      return VALID_DOMAIN.test(encoded) ? encoded : null;
    } catch {
      return null;
    }
  }

  /** Accepts plain domain lines and hosts-file lines ("0.0.0.0 domain"). */
  static fromLines(lines: Iterable<string>): DomainSet {
    const hashes: bigint[] = [];
    for (const line of lines) {
      const hashIdx = line.indexOf('#');
      const clean = (hashIdx >= 0 ? line.slice(0, hashIdx) : line).trim();
      if (!clean) continue;
      let token = clean;
      if (clean.startsWith('0.0.0.0') || clean.startsWith('127.0.0.1')) {
        const spaceIdx = clean.indexOf(' ');
        if (spaceIdx < 0) continue;
        token = clean.slice(spaceIdx + 1).trim().split(' ')[0] ?? '';
      }
      const d = token.toLowerCase();
      if (!VALID_DOMAIN.test(d)) continue;
      hashes.push(fnv1a64(d));
    }
    hashes.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    return new DomainSet(hashes);
  }
}
