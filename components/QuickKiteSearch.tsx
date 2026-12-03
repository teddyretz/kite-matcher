'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { track } from '@vercel/analytics/react';
import { searchKites, type KiteSearchItem } from '@/lib/kiteSearch';

export default function QuickKiteSearch({ items }: { items: KiteSearchItem[] }) {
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

  return (
    <div
      ref={containerRef}
      className="mt-7 max-w-lg border border-gray-200 bg-card p-4"
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <label htmlFor="quick-kite-search" className="block text-sm font-semibold text-slate">
        Already found your kite?{' '}
        <span className="font-normal text-gray-600">Look at aggregated reviews here:</span>
      </label>

      <form onSubmit={handleSubmit} className="relative mt-2.5">
        <div className="flex">
          <div className="relative flex-1">
            <input
              id="quick-kite-search"
              type="text"
              role="combobox"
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
              placeholder="Search a kite (e.g. Orbit, Evo SLS, XR8, Bandit)..."
              className="w-full border border-r-0 border-gray-300 bg-surface px-3 py-2.5 pr-8 text-sm text-slate placeholder:text-gray-400 focus:border-ocean focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear kite search"
                onClick={() => {
                  setQuery('');
                  setActiveIndex(0);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-1 text-sm text-gray-400 hover:text-slate"
              >
                ×
              </button>
            )}
          </div>
          <button
            type="submit"
            className="shrink-0 border border-ocean bg-ocean px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-ocean-dark"
          >
            Go →
          </button>
        </div>

        {showDropdown && (
          <div
            id="quick-kite-search-listbox"
            role="listbox"
            className="absolute left-0 right-0 top-full z-30 mt-1 border border-gray-300 bg-card shadow-lg"
          >
            {results.length > 0 ? (
              <>
                <ul className="divide-y divide-gray-200">
                  {results.map((item, idx) => (
                    <li key={item.slug} role="option" aria-selected={idx === activeIndex}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => goToKite(item)}
                        className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors ${
                          idx === activeIndex ? 'bg-ocean-light' : 'hover:bg-surface'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate">
                            {item.brand} {item.model}
                          </p>
                          <p className="font-mono text-[11px] tabular-nums text-gray-500">
                            {item.year}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          {item.rating !== null ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-bold tabular-nums text-slate">
                                {item.rating.toFixed(1)}/5
                              </span>
                              <span className="text-[11px] text-gray-500">
                                ({item.sourceCount})
                              </span>
                              {item.independenceLabel && (
                                <span
                                  className={`hidden sm:inline-block border px-1.5 py-0.5 text-[10px] font-semibold ${
                                    item.independenceTier === 'independent'
                                      ? 'border-emerald-300 text-emerald-700'
                                      : item.independenceTier === 'shop-only'
                                      ? 'border-amber-300 text-amber-700'
                                      : 'border-gray-300 text-gray-500'
                                  }`}
                                >
                                  {item.independenceLabel}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-gray-400">Specs &amp; rider reviews</span>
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
                    className="block border-t border-gray-200 bg-surface px-3 py-2 text-xs font-semibold text-ocean hover:underline"
                  >
                    See all {totalMatches} matching kites →
                  </Link>
                )}
              </>
            ) : (
              <div className="p-3 text-xs text-gray-500">
                No kites matching &ldquo;{query.trim()}&rdquo;.{' '}
                <Link href="/kites" className="font-semibold text-ocean hover:underline">
                  Browse all kites →
                </Link>
              </div>
            )}
          </div>
        )}
      </form>

      {popularReviewed.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-gray-400">Popular reviews:</span>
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
              className="border border-gray-200 bg-surface px-2 py-0.5 text-gray-600 transition-colors hover:border-ocean hover:text-ocean"
            >
              {item.brand} {item.model}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
