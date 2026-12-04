'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { track } from '@vercel/analytics/react';
import { Button, Card, Chip, Input, Surface } from '@heroui/react';
import { searchKites, type KiteSearchItem } from '@/lib/kiteSearch';

export default function QuickKiteSearch({
  items,
  compact = false,
}: {
  items: KiteSearchItem[];
  compact?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchKites(items, query, 6), [items, query]);
  const totalMatches = useMemo(() => searchKites(items, query, items.length).length, [items, query]);

  // Show a compact row of top multi-source reviewed kites when the box is empty.
  const popularReviewed = useMemo(
    () =>
      [...items]
        .filter((k) => k.rating !== null)
        .sort((a, b) => b.sourceCount - a.sourceCount || b.year - a.year || (b.rating ?? 0) - (a.rating ?? 0))
        .slice(0, 4),
    [items],
  );

  const goToKite = (item: KiteSearchItem) => {
    track('quick_kite_search_selected', {
      slug: item.slug,
      query: query.trim().slice(0, 60),
      has_review: item.rating !== null,
    });
    setOpen(false);
    router.push(`/kite/${item.slug}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push('/kites');
      return;
    }
    const target = results[activeIndex] ?? results[0];
    if (target) {
      goToKite(target);
      return;
    }
    router.push(`/kites?q=${encodeURIComponent(trimmed)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showDropdown = open && query.trim().length > 0;

  const dropdown = showDropdown ? (
    <Surface
      id="quick-kite-search-listbox"
      role="listbox"
      className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-border bg-overlay shadow-xl"
    >
      {results.length > 0 ? (
        <>
          <ul className="divide-y divide-separator">
            {results.map((item, idx) => (
              <li key={item.slug} role="option" aria-selected={idx === activeIndex}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => goToKite(item)}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                    idx === activeIndex ? 'bg-accent-soft' : 'hover:bg-surface-secondary'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {item.brand} {item.model}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-muted">
                      {item.year}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {item.rating !== null ? (
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                          {item.rating.toFixed(1)}/5
                        </span>
                        <span className="text-[11px] text-muted">({item.sourceCount})</span>
                        {item.independenceLabel && (
                          <Chip
                            size="sm"
                            variant="soft"
                            color={
                              item.independenceTier === 'independent'
                                ? 'success'
                                : item.independenceTier === 'shop-only'
                                  ? 'warning'
                                  : 'default'
                            }
                            className="hidden sm:inline-flex"
                          >
                            {item.independenceLabel}
                          </Chip>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-muted">Specs &amp; rider reviews</span>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
          {totalMatches > results.length && (
            <Link
              href={`/kites?q=${encodeURIComponent(query.trim())}`}
              onClick={() => setOpen(false)}
              className="block border-t border-separator bg-surface-secondary px-3.5 py-2.5 text-xs font-semibold text-accent hover:underline"
            >
              See all {totalMatches} matching kites →
            </Link>
          )}
        </>
      ) : (
        <div className="p-3.5 text-xs text-muted">
          No kites matching &ldquo;{query.trim()}&rdquo;.{' '}
          <Link href="/kites" className="font-semibold text-accent hover:underline">
            Browse all kites →
          </Link>
        </div>
      )}
    </Surface>
  ) : null;

  if (compact) {
    return (
      <div
        ref={containerRef}
        className="w-full lg:w-80 xl:w-96"
        onBlur={(e) => {
          if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
            setOpen(false);
          }
        }}
      >
        <form onSubmit={handleSubmit} className="relative">
          <div className="flex items-center gap-2 rounded-full border border-white/25 bg-slate-950/55 px-3.5 py-2 backdrop-blur-md transition-colors focus-within:border-sky-400/70 focus-within:bg-slate-950/75">
            <svg
              className="h-4 w-4 shrink-0 text-white/60"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"
              />
            </svg>
            <input
              id="quick-kite-search"
              type="text"
              role="combobox"
              aria-label="Search a specific kite"
              aria-expanded={showDropdown}
              aria-controls="quick-kite-search-listbox"
              aria-autocomplete="list"
              autoComplete="off"
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
                setOpen(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Jump to a kite (Orbit, Evo, Bandit...)"
              className="w-full bg-transparent text-xs text-white placeholder:text-white/60 focus:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear kite search"
                onClick={() => {
                  setQuery('');
                  setActiveIndex(0);
                }}
                className="rounded-full px-1 text-sm text-white/65 hover:text-white"
              >
                ×
              </button>
            )}
          </div>
          {dropdown}
        </form>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="mt-7 max-w-lg"
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <Card className="border border-border p-4">
        <label htmlFor="quick-kite-search" className="block text-sm font-semibold text-foreground">
          Already found your kite?{' '}
          <span className="font-normal text-muted">Look at aggregated reviews here:</span>
        </label>

        <form onSubmit={handleSubmit} className="relative mt-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                id="quick-kite-search"
                type="text"
                role="combobox"
                aria-expanded={showDropdown}
                aria-controls="quick-kite-search-listbox"
                aria-autocomplete="list"
                autoComplete="off"
                variant="secondary"
                fullWidth
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                  setOpen(true);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search a kite (e.g. Orbit, Evo SLS, XR8, Bandit)..."
                className="border border-border pr-8"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear kite search"
                  onClick={() => {
                    setQuery('');
                    setActiveIndex(0);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full px-1 text-sm text-muted hover:text-foreground"
                >
                  ×
                </button>
              )}
            </div>
            <Button type="submit" variant="primary" className="shrink-0">
              Go →
            </Button>
          </div>

          {dropdown}
        </form>

        {popularReviewed.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-muted">Popular reviews:</span>
            {popularReviewed.map((item) => (
              <Link
                key={item.slug}
                href={`/kite/${item.slug}`}
                onClick={() =>
                  track('quick_kite_search_selected', {
                    slug: item.slug,
                    query: 'popular_chip',
                    has_review: true,
                  })
                }
              >
                <Chip
                  size="sm"
                  variant="soft"
                  color="default"
                  className="cursor-pointer transition-colors hover:bg-accent-soft hover:text-accent-soft-foreground"
                >
                  {item.brand} {item.model}
                </Chip>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
