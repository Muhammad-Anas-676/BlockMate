import { DomainSet } from './domainSet';

export enum Reason {
  OWN_LIST = 'OWN_LIST',
  SOCIAL = 'SOCIAL',
  ADS = 'ADS',
  ADULT = 'ADULT',
  BROWSER_DNS = 'BROWSER_DNS',
  APP = 'APP',
}

export const REASON_LABELS: Record<Reason, string> = {
  [Reason.OWN_LIST]: 'My list',
  [Reason.SOCIAL]: 'Social media',
  [Reason.ADS]: 'Ads / tracker',
  [Reason.ADULT]: 'Adult content',
  [Reason.BROWSER_DNS]: 'Browser secure DNS',
  [Reason.APP]: 'App blocker',
};

export type Verdict =
  | { kind: 'block'; reason: Reason }
  | { kind: 'forward'; familyFilter: boolean };

export class RuleSet {
  constructor(
    public readonly ownList: DomainSet,
    public readonly allowList: DomainSet,
    public readonly social: DomainSet | null,
    public readonly ads: DomainSet[],
    public readonly adult: boolean
  ) {}

  /** When active is false (outside schedule window), everything is forwarded unfiltered. */
  decide(domain: string, active: boolean): Verdict {
    if (!active || this.allowList.matches(domain)) {
      return { kind: 'forward', familyFilter: false };
    }
    if (domain.toLowerCase() === 'use-application-dns.net') {
      return { kind: 'block', reason: Reason.BROWSER_DNS };
    }
    if (this.ownList.matches(domain)) {
      return { kind: 'block', reason: Reason.OWN_LIST };
    }
    if (this.social?.matches(domain)) {
      return { kind: 'block', reason: Reason.SOCIAL };
    }
    if (this.ads.some((set) => set.matches(domain))) {
      return { kind: 'block', reason: Reason.ADS };
    }
    return { kind: 'forward', familyFilter: this.adult };
  }
}

/** Minutes are counted from midnight. A window may cross midnight; equal ends mean all day. */
export function inWindow(now: number, start: number, end: number): boolean {
  if (start === end) return true;
  if (start < end) return now >= start && now < end;
  return now >= start || now < end;
}

export function formatClock(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
