'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Button } from '@heroui/react';
import { CompareProvider } from '@/components/CompareContext';
import CompareDrawer from '@/components/CompareDrawer';
import CompareNavLink from '@/components/CompareNavLink';
import SiteFooter from '@/components/SiteFooter';
import ThemeToggle from '@/components/ThemeToggle';

const navLinks = [
  { href: '/', label: 'Matcher' },
  { href: '/kites', label: 'Index' },
  { href: '/quiver', label: 'Quiver' },
  { href: '/deals', label: 'Deals' },
  { href: '/about', label: 'About' },
];

function navLinkClass(active: boolean) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    active
      ? 'bg-accent-soft text-accent-soft-foreground'
      : 'text-muted hover:bg-surface-secondary hover:text-foreground'
  }`;
}

export default function FrontendLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <CompareProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-accent-foreground"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-base font-bold tracking-tight text-foreground select-none"
            >
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-xs font-bold tracking-tight text-accent-foreground shadow-sm">
                FMK
              </span>
              <span>FindMyKite</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
              {navLinks.map((link) => {
                const active =
                  link.href === '/'
                    ? pathname === '/'
                    : pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={navLinkClass(active)}
                    aria-current={active ? 'page' : undefined}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <CompareNavLink
                className={navLinkClass(pathname === '/compare' || pathname.startsWith('/compare/'))}
              />
            </nav>

            <div className="hidden md:flex items-center gap-2">
              <ThemeToggle />
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <ThemeToggle />
              <Button
                isIconOnly
                size="sm"
                variant="tertiary"
                onPress={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle menu"
                aria-expanded={mobileOpen}
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {mobileOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </Button>
            </div>
          </div>

          {mobileOpen && (
            <nav className="space-y-1 border-t border-border pb-4 pt-3 md:hidden" aria-label="Mobile">
              {navLinks.map((link) => {
                const active =
                  link.href === '/'
                    ? pathname === '/'
                    : pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`block rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-accent-soft text-accent-soft-foreground'
                        : 'text-muted hover:bg-surface-secondary hover:text-foreground'
                    }`}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? 'page' : undefined}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <CompareNavLink
                className="block rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface-secondary hover:text-foreground"
                onClick={() => setMobileOpen(false)}
              />
            </nav>
          )}
        </div>
      </header>

      <main id="main-content" className="pb-24 lg:pb-0">
        {children}
      </main>
      <SiteFooter />
      <CompareDrawer />
    </CompareProvider>
  );
}
