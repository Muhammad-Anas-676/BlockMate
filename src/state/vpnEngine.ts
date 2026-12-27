import { ADS_DOMAINS, SOCIAL_DOMAINS } from '../core/assets';
import { DomainSet } from '../core/domainSet';
import { Reason, RuleSet, inWindow } from '../core/rules';
import { Settings } from '../data/settings';

export enum Protection {
  OFF = 'OFF',
  STARTING = 'STARTING',
  ON = 'ON',
  FAILED = 'FAILED',
}

export interface LogEntry {
  id: number;
  time: number;
  domain: string;
  reason: Reason;
}

export interface LookupResult {
  domain: string;
  blocked: boolean;
  reason?: Reason;
  addresses?: string[];
  cached?: boolean;
  error?: string;
}

const PLAIN_DOH = 'https://cloudflare-dns.com/dns-query';
const FAMILY_DOH = 'https://family.cloudflare-dns.com/dns-query';

const SOCIAL_SET = DomainSet.fromLines(SOCIAL_DOMAINS);
const ADS_SET = DomainSet.fromLines(ADS_DOMAINS);
const EMPTY_SET = DomainSet.fromLines([]);

interface DohJsonResponse {
  Status?: number;
  Answer?: Array<{ type: number; data: string; TTL?: number }>;
}

interface CacheEntry {
  expiresAt: number;
  addresses: string[];
  sinkholed: boolean;
}

const MAX_CACHE_ENTRIES = 256;
const DEFAULT_TTL_MS = 60_000;
const dnsCache = new Map<string, CacheEntry>();

function pruneCache(now: number): void {
  if (dnsCache.size <= MAX_CACHE_ENTRIES) return;
  for (const [k, v] of dnsCache) {
    if (v.expiresAt <= now) dnsCache.delete(k);
  }
  while (dnsCache.size > MAX_CACHE_ENTRIES) {
    const oldest = dnsCache.keys().next().value;
    if (oldest === undefined) break;
    dnsCache.delete(oldest);
  }
}

export function clearDnsCache(): void {
  dnsCache.clear();
}

export function getDnsCacheSize(): number {
  return dnsCache.size;
}

/**
 * Checks a domain using BlockMate's exact RuleSet logic, an in-memory TTL DNS cache,
 * and Cloudflare DNS-over-HTTPS (including IPv4 0.0.0.0 and IPv6 :: sinkhole detection).
 */
export async function lookupDomain(domain: string, settings: Settings): Promise<LookupResult> {
  const rules = new RuleSet(
    settings.blockOwn ? DomainSet.fromLines(settings.blockList) : EMPTY_SET,
    DomainSet.fromLines(settings.allowList),
    settings.blockSocial ? SOCIAL_SET : null,
    settings.blockAds ? [ADS_SET] : [],
    settings.blockAdult
  );

  const now = new Date();
  const minute = now.getHours() * 60 + now.getMinutes();
  const active =
    !settings.scheduleOn || inWindow(minute, settings.scheduleStart, settings.scheduleEnd);

  const verdict = rules.decide(domain, active);
  if (verdict.kind === 'block') {
    return { domain, blocked: true, reason: verdict.reason };
  }

  const cacheKey = `${verdict.familyFilter ? 'family' : 'plain'}:${domain.toLowerCase()}`;
  const nowMs = Date.now();
  const hit = dnsCache.get(cacheKey);
  if (hit && hit.expiresAt > nowMs) {
    if (verdict.familyFilter && hit.sinkholed) {
      return { domain, blocked: true, reason: Reason.ADULT, addresses: hit.addresses, cached: true };
    }
    return { domain, blocked: false, addresses: hit.addresses, cached: true };
  }

  try {
    const endpoint = verdict.familyFilter ? FAMILY_DOH : PLAIN_DOH;
    const url = `${endpoint}?name=${encodeURIComponent(domain)}&type=A`;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      headers: { Accept: 'application/dns-json' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) {
      return { domain, blocked: false, error: `DNS lookup returned ${res.status}` };
    }
    const data = (await res.json()) as DohJsonResponse;
    const answers = (data.Answer ?? []).filter((a) => a.type === 1 || a.type === 28);
    const addresses = answers.map((a) => a.data);
    const sinkholed =
      verdict.familyFilter && addresses.some((addr) => addr === '0.0.0.0' || addr === '::');
    const minTtlSec = answers.reduce(
      (min, a) => (typeof a.TTL === 'number' && a.TTL > 0 ? Math.min(min, a.TTL) : min),
      DEFAULT_TTL_MS / 1000
    );
    const ttlMs = Math.max(15_000, Math.min(600_000, minTtlSec * 1000));
    dnsCache.set(cacheKey, {
      expiresAt: nowMs + ttlMs,
      addresses,
      sinkholed,
    });
    pruneCache(nowMs);

    if (sinkholed) {
      return { domain, blocked: true, reason: Reason.ADULT, addresses };
    }
    return { domain, blocked: false, addresses };
  } catch {
    return { domain, blocked: false, error: 'Could not reach Cloudflare DNS' };
  }
}
