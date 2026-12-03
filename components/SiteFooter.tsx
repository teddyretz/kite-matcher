'use client';

import Link from 'next/link';
import { Separator } from '@heroui/react';
import { STYLE_ZONES } from '@/lib/seo';

const footerLinks = [
  { href: '/', label: 'Matcher' },
  { href: '/kites', label: 'Index' },
  { href: '/quiver', label: 'Quiver' },
  { href: '/deals', label: 'Deals' },
  { href: '/compare', label: 'Compare' },
  { href: '/about', label: 'About' },
];

export default function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold tracking-tight text-foreground select-none">
              <span className="grid h-6 w-6 place-items-center rounded-lg bg-accent text-[10px] font-bold text-accent-foreground">
                FMK
              </span>
              <span>FindMyKite</span>
            </Link>
            <p className="mt-2.5 text-xs leading-relaxed text-muted">
              Kite specs, sizing, and labeled video reviews. Fit scores use specs only, never
              shop ties or affiliate links.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <nav className="flex flex-wrap gap-x-5 gap-y-2">
              {footerLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-xs font-semibold text-foreground/80 transition-colors hover:text-accent"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <nav className="flex flex-wrap gap-x-4 gap-y-1.5">
              {STYLE_ZONES.map((zone) => (
                <Link
                  key={zone.slug}
                  href={`/kites/${zone.slug}`}
                  className="text-xs text-muted transition-colors hover:text-accent"
                >
                  {zone.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        <Separator className="my-6" />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] text-muted">
            © {new Date().getFullYear()} findmykite.com
          </p>
          <p className="text-[11px] text-muted">
            Retailer links go to external shops. Confirm live pricing and size stock before buying.
          </p>
        </div>
      </div>
    </footer>
  );
}
