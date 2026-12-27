/*
 * Adaptive salted PBKDF2-HMAC-SHA256 hash of the settings PIN.
 * Stores iteration count inside the hash ("iterations:salt:hash") while
 * remaining backwards-compatible with legacy "salt:hash" (600,000 iterations).
 */

export const LEGACY_ITERATIONS = 600_000;
export const LITE_ITERATIONS = 120_000;
export const STANDARD_ITERATIONS = 310_000;
export const MODERN_ITERATIONS = 600_000;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function derive(
  pin: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

export function isValidPin(pin: string): boolean {
  return pin.length >= 4 && pin.length <= 8 && /^[0-9]+$/.test(pin);
}

export async function createPinHash(
  pin: string,
  iterations: number = STANDARD_ITERATIONS
): Promise<string> {
  const safeIterations = Math.max(100_000, Math.min(1_000_000, Math.round(iterations)));
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const derived = await derive(pin, salt, safeIterations);
  return `${safeIterations}:${toBase64(salt)}:${toBase64(derived)}`;
}

export async function verifyPinHash(pin: string, stored: string): Promise<boolean> {
  if (!pin || !stored) return false;
  const parts = stored.split(':');
  try {
    let iterations = LEGACY_ITERATIONS;
    let saltB64 = '';
    let hashB64 = '';
    if (parts.length === 2) {
      // Backwards-compatible legacy format: salt:hash
      [saltB64, hashB64] = parts;
    } else if (parts.length === 3) {
      iterations = Number(parts[0]);
      if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 2_000_000) {
        return false;
      }
      saltB64 = parts[1];
      hashB64 = parts[2];
    } else {
      return false;
    }
    const salt = fromBase64(saltB64);
    const expected = fromBase64(hashB64);
    const actual = await derive(pin, salt, iterations);
    return constantTimeEqual(actual, expected);
  } catch {
    return false;
  }
}
