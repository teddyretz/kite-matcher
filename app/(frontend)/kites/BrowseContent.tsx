'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Button, Card, Input, Tabs } from '@heroui/react';
import type { DisciplineKey, Kite } from '@/lib/types';
import { displayFitScore, scoreKite } from '@/lib/matcher';
import { applyFilters, filtersToRiderProfile, useFilters, type SortOption } from '@/lib/useFilters';
import KiteCard, { type KiteCardUsedDealSummary } from '@/components/KiteCard';
import KiteFilters from '@/components/KiteFilters';

const DISCIPLINES: Array<{ value: DisciplineKey; label: string }> = [
  { value: 'freeride', label: 'Freeride' },
  { value: 'big_air', label: 'Big Air' },
  { value: 'wave', label: 'Wave' },
  { value: 'foil', label: 'Foil' },
  { value: 'freestyle', label: 'Freestyle' },
];

export default function BrowseContent({
  kites,
  usedDealSummaries = {},
}: {
  kites: Kite[];
  usedDealSummaries?: Record<string, KiteCardUsedDealSummary>;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { filters, setFilters } = useFilters();
  const query = searchParams.get('q') ?? '';
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [visibleCount, setVisibleCount] = useState(18);
  const [copied, setCopied] = useState(false);

  const setQueryParam = useCallback(
    (value: string) => {
      const next = new URLSearchParams(searchParams.toString());
      if (value.trim()) next.set('q', value);
      else next.delete('q');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  const hasActiveParams = searchParams.toString().length > 0;

  const copyFilteredLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable.
    }
  };

  const profile = useMemo(() => filtersToRiderProfile(filters), [filters]);

  const scoredAndSorted = useMemo(() => {
    const filtered = applyFilters(kites, filters);
    const normalizedQuery = query.trim().toLowerCase();
    const searched = normalizedQuery
      ? filtered.filter((kite) =>
          `${kite.brand} ${kite.model} ${kite.year} ${kite.canopy_shape}`
            .toLowerCase()
            .includes(normalizedQuery),
        )
      : filtered;

    const withScores = searched.map((kite) => ({
      kite,
      score: scoreKite(kite, profile),
    }));

    switch (filters.sort) {
      case 'match':
        return withScores.sort((a, b) => b.score - a.score);
      case 'price-low':
        return withScores.sort((a, b) => a.kite.price_new - b.kite.price_new);
      case 'price-high':
        return withScores.sort((a, b) => b.kite.price_new - a.kite.price_new);
      case 'rating':
        return withScores.sort(
          (a, b) => (b.kite.structured_review?.rating ?? 0) - (a.kite.structured_review?.rating ?? 0),
        );
      case 'alpha':
      default:
        return withScores.sort((a, b) =>
          `${a.kite.brand} ${a.kite.model}`.localeCompare(`${b.kite.brand} ${b.kite.model}`),
        );
    }
  }, [kites, filters, profile, query]);

  const visibleKites = scoredAndSorted.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-2 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
            Kite index
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-foreground">
            All {kites.length} active kites
          </h1>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-muted tabular-nums">
          <span>{scoredAndSorted.length} shown</span>
          {hasActiveParams && (
            <Button
              size="sm"
              variant="tertiary"
              onPress={copyFilteredLink}
              className="rounded-full px-3 text-xs font-semibold"
            >
              {copied ? 'Link copied ✓' : 'Copy link'}
            </Button>
          )}
        </div>
      </div>

      {/* Discipline quick-rank bar (unified matcher) */}
      <Card className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
              Rank for:
            </span>
            {DISCIPLINES.map((d) => {
              const active = filters.sort === 'match' && filters.discipline === d.value;
              return (
                <Button
                  key={d.value}
                  size="sm"
                  variant={active ? 'primary' : 'tertiary'}
                  onPress={() => setFilters({ discipline: d.value, sort: 'match' })}
                  aria-pressed={active}
                  className="rounded-full px-3 text-xs font-semibold"
                >
                  {d.label}
                </Button>
              );
            })}
          </div>

          <Tabs
            selectedKey={viewMode}
            onSelectionChange={(key) => setViewMode(key === 'table' ? 'table' : 'cards')}
            className="w-fit"
          >
            <Tabs.ListContainer>
              <Tabs.List aria-label="Catalog view mode">
                <Tabs.Tab id="cards">
                  Cards
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="table">
                  Spec table
                  <Tabs.Indicator />
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>
        </div>
      </Card>

      {/* Search + sort */}
      <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <Input
          type="search"
          value={query}
          onChange={(e) => {
            setQueryParam(e.target.value);
            setVisibleCount(18);
          }}
          placeholder="Filter by brand, model, year, or canopy shape..."
          className="flex-1 sm:max-w-md"
        />
        <select
          value={filters.sort}
          onChange={(e) => setFilters({ sort: e.target.value as SortOption })}
          className="min-h-10 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground"
          aria-label="Sort kites"
        >
          <option value="alpha">A–Z</option>
          <option value="match">Best fit ({filters.discipline.replace('_', ' ')})</option>
          <option value="price-low">Price: low → high</option>
          <option value="price-high">Price: high → low</option>
          <option value="rating">Review score</option>
        </select>
      </div>

      <div className="flex flex-col gap-5 lg:flex-row lg:gap-8">
        <KiteFilters kites={kites} />
        <div className="min-w-0 flex-1">
          {viewMode === 'table' ? (
            <Card className="overflow-x-auto p-0">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-secondary font-mono text-[10px] uppercase tracking-wider text-muted">
                    <th className="p-3.5">Kite</th>
                    <th className="p-3.5">Shape</th>
                    <th className="p-3.5">Struts</th>
                    <th className="p-3.5">Bar</th>
                    <th className="p-3.5">Wind</th>
                    <th className="p-3.5">Feel</th>
                    <th className="p-3.5 text-right">Price</th>
                    {filters.sort === 'match' && <th className="p-3.5 text-right">Fit</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {visibleKites.map(({ kite, score }) => (
                    <tr key={kite.id} className="transition-colors hover:bg-surface-secondary/60">
                      <td className="p-3.5">
                        <Link href={`/kite/${kite.slug}`} className="font-semibold text-foreground hover:text-accent">
                          {kite.brand} {kite.model}
                        </Link>
                        <span className="ml-1.5 font-mono text-[10px] text-muted">{kite.year}</span>
                      </td>
                      <td className="p-3.5 font-mono uppercase text-muted">{kite.canopy_shape}</td>
                      <td className="p-3.5 font-mono tabular-nums text-muted">{kite.strut_count}</td>
                      <td className="p-3.5 font-mono text-muted">{kite.bar_type}</td>
                      <td className="p-3.5 font-mono tabular-nums text-muted">
                        {kite.wind_range_low}–{kite.wind_range_high}kt
                      </td>
                      <td className="p-3.5 capitalize text-muted">
                        {kite.bar_pressure} / {kite.flying_style.replace(/-/g, ' ')}
                      </td>
                      <td className="p-3.5 text-right font-mono font-semibold tabular-nums text-foreground">
                        ${kite.price_new.toLocaleString()}
                      </td>
                      {filters.sort === 'match' && (
                        <td className="p-3.5 text-right font-mono font-bold tabular-nums text-accent">
                          {displayFitScore(score)}%
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleKites.map(({ kite, score }) => (
                <KiteCard
                  key={kite.id}
                  kite={kite}
                  matchScore={filters.sort === 'match' ? score : undefined}
                  usedDealSummary={usedDealSummaries[kite.slug]}
                />
              ))}
            </div>
          )}

          {scoredAndSorted.length === 0 && (
            <Card className="py-16 text-center text-sm text-muted">
              No kites match your filters.
            </Card>
          )}

          {visibleCount < scoredAndSorted.length && (
            <div className="mt-6 text-center">
              <Button
                variant="secondary"
                onPress={() => setVisibleCount((c) => c + 18)}
                className="rounded-full px-6 font-semibold"
              >
                Show 18 more ({scoredAndSorted.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
