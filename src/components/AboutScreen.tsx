import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { ThemeInfo } from '../theme/tonal';
import { AppIcon } from './AppIcon';
import { BottomSheet } from './BottomSheet';
import { SectionCard } from './Common';
import { SignatureCard } from './Signature';

interface AboutScreenProps {
  theme: ThemeInfo;
}

type LegalDoc = 'privacy' | 'terms' | 'licenses' | null;

const MIT_LICENSE = `MIT License (StevenBlack/hosts)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.`;

const OFL_LICENSE = `SIL Open Font License 1.1 (Dancing Script)

Copyright (c) Dancing Script Project Authors.

Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the Font Software, subject to the conditions of the SIL Open Font License Version 1.1. The Font Software is provided "AS IS", without warranty of any kind.`;

const APACHE_NOTICE = `Apache License 2.0 (Kotlin, Jetpack Compose, AndroidX, DataStore, Lucide Icons)

Licensed under the Apache License, Version 2.0 (the "License"); you may not use these components except in compliance with the License. Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.`;

export function AboutScreen({ theme }: AboutScreenProps) {
  const [doc, setDoc] = useState<LegalDoc>(null);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="bm-stagger-1 flex items-center gap-2.5">
        <AppIcon size={34} />
        <h2
          className="text-[22px] font-semibold tracking-tight"
          style={{ color: 'var(--bm-on-surface)' }}
        >
          BlockMate 1.0
        </h2>
      </div>
      <div className="bm-stagger-2 w-full flex justify-center">
        <SignatureCard theme={theme} />
      </div>

      <div className="bm-stagger-3 w-full">
        <SectionCard amoled={theme.amoled}>
          <div className="divide-y" style={{ borderColor: 'var(--bm-outline-variant)' }}>
            {[
              {
                id: 'privacy' as const,
                title: 'Privacy Policy',
                subtitle: 'Local-only DNS & app inspection, zero analytics',
              },
              {
                id: 'terms' as const,
                title: 'Terms of Use & Disclaimers',
                subtitle: 'Best-effort blocking limits & PIN reset notice',
              },
              {
                id: 'licenses' as const,
                title: 'Open-Source Licenses',
                subtitle: 'MIT (StevenBlack), SIL OFL 1.1 (Dancing Script), Apache 2.0',
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDoc(item.id)}
                className="bm-press w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 min-h-[60px]"
              >
                <div className="min-w-0">
                  <div
                    className="text-[15px] font-medium"
                    style={{ color: 'var(--bm-on-surface)' }}
                  >
                    {item.title}
                  </div>
                  <div
                    className="text-[13px] mt-0.5"
                    style={{ color: 'var(--bm-on-surface-variant)' }}
                  >
                    {item.subtitle}
                  </div>
                </div>
                <ChevronRight
                  size={18}
                  style={{ color: 'var(--bm-on-surface-variant)' }}
                />
              </button>
            ))}
          </div>
        </SectionCard>
      </div>

      <p
        className="bm-stagger-4 text-[12px] text-center"
        style={{ color: 'var(--bm-on-surface-variant)' }}
      >
        Ad list: StevenBlack hosts (MIT). Font: Dancing Script (OFL).
      </p>

      <BottomSheet
        open={doc !== null}
        onClose={() => setDoc(null)}
        title={
          doc === 'privacy'
            ? 'Privacy Policy'
            : doc === 'terms'
              ? 'Terms of Use & Disclaimers'
              : 'Open-Source Licenses'
        }
      >
        {doc === 'privacy' && (
          <div
            className="space-y-3 text-[14px] leading-relaxed"
            style={{ color: 'var(--bm-on-surface-variant)' }}
          >
            <p>
              <strong style={{ color: 'var(--bm-on-surface)' }}>Local DNS inspection:</strong>{' '}
              BlockMate filters website lookups directly on your device. There is no remote
              VPN server. Lookups that are not blocked are forwarded encrypted over HTTPS
              to Cloudflare DNS (<code>cloudflare-dns.com</code> or{' '}
              <code>family.cloudflare-dns.com</code> when Adult content filtering is enabled).
            </p>
            <p>
              <strong style={{ color: 'var(--bm-on-surface)' }}>App Blocker privacy:</strong>{' '}
              On Android, the AccessibilityService reads only the foreground package name
              to show the Block Shield. Screen text, passwords, messages, and keystrokes
              are never accessed or stored.
            </p>
            <p>
              <strong style={{ color: 'var(--bm-on-surface)' }}>Session log &amp; PIN:</strong>{' '}
              Blocked lookup logs are stored in memory only and cleared when the app closes.
              Your settings PIN is never stored directly—only an adaptive salted
              PBKDF2-HMAC-SHA256 hash is kept locally.
            </p>
            <p>
              <strong style={{ color: 'var(--bm-on-surface)' }}>Zero telemetry:</strong>{' '}
              BlockMate has no accounts, no analytics, no advertising SDKs, and no backend
              server of its own.
            </p>
          </div>
        )}

        {doc === 'terms' && (
          <div
            className="space-y-3 text-[14px] leading-relaxed"
            style={{ color: 'var(--bm-on-surface-variant)' }}
          >
            <p>
              <strong style={{ color: 'var(--bm-on-surface)' }}>Best-effort blocking:</strong>{' '}
              BlockMate blocks entire domains and selected app packages on a best-effort
              basis. It cannot block individual videos, comments, or posts inside an allowed
              app.
            </p>
            <p>
              <strong style={{ color: 'var(--bm-on-surface)' }}>Known limits:</strong>{' '}
              Apps or browsers with hardcoded DNS, built-in Secure DNS (DoH), or Android
              Private DNS may bypass local DNS filtering. Aggressive OEM battery savers or
              Android Advanced Protection restrictions can stop background services.
            </p>
            <p>
              <strong style={{ color: 'var(--bm-on-surface)' }}>Web edition note:</strong>{' '}
              Web browsers cannot create a system-wide VPN tunnel or intercept OS app
              launches. In this web build, rules and Cloudflare DNS-over-HTTPS lookups run
              inside the app.
            </p>
            <p>
              <strong style={{ color: 'var(--bm-on-surface)' }}>Non-recoverable PIN:</strong>{' '}
              If you forget your PIN, you must clear the app’s stored data to reset it.
            </p>
            <p>
              <strong style={{ color: 'var(--bm-on-surface)' }}>Emergency safety:</strong>{' '}
              Critical system settings, phone, and emergency dialer packages are always
              excluded from blocking.
            </p>
          </div>
        )}

        {doc === 'licenses' && (
          <div className="space-y-4 text-[12px] leading-relaxed font-mono whitespace-pre-wrap">
            <div
              className="p-3.5 rounded-2xl"
              style={{
                backgroundColor: 'var(--bm-highest)',
                color: 'var(--bm-on-surface)',
              }}
            >
              {MIT_LICENSE}
            </div>
            <div
              className="p-3.5 rounded-2xl"
              style={{
                backgroundColor: 'var(--bm-highest)',
                color: 'var(--bm-on-surface)',
              }}
            >
              {OFL_LICENSE}
            </div>
            <div
              className="p-3.5 rounded-2xl"
              style={{
                backgroundColor: 'var(--bm-highest)',
                color: 'var(--bm-on-surface)',
              }}
            >
              {APACHE_NOTICE}
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => setDoc(null)}
            className="px-6 h-11 rounded-full text-[14px] font-medium"
            style={{
              backgroundColor: 'var(--bm-primary)',
              color: 'var(--bm-on-primary)',
            }}
          >
            Close
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
