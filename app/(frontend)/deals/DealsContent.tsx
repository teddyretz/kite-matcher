'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { track } from '@vercel/analytics/react';
import { Button, Card, Chip, Input, Separator } from '@heroui/react';
import type { BarType, DisciplineKey } from '@/lib/types';
import type { UsedDeal } from '@/lib/usedDeals';
import { useUrlSearchParams } from '@/lib/useUrlParams';

export interface EnrichedUsedDeal extends UsedDeal {
  brand: string;
  model: string;
  year: number;
  price_new: number;
  bar_type: BarType;
  aluula: boolean;
  brainchild: boolean;
  primaryDiscipline: DisciplineKey;
  reviewRating: number | null;
  reviewCount: number;
  savingsPct: number | null;
}

type SizeBucket = 'all' | 'small' | 'mid' | 'large' | 'lightwind';
type SortKey = 'savings' | 'price-low' | 'price-high' | 'rating';

const VALID_DISCIPLINES = new Set<string>(['freeride', 'big_air', 'wave', 'foil', 'freestyle']);
const VALID_SIZE_BUCKETS = new Set<string>(['all', 'small', 'mid', 'large', 'lightwind']);
const VALID_SORTS = new Set<string>(['savings', 'price-low', 'price-high', 'rating']);

const DISCIPLINE_OPTIONS: Array<{ value: DisciplineKey | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'freeride', label: 'Freeride' },
  { value: 'big_air', label: 'Big Air' },
  { value: 'wave', label: 'Wave' },
  { value: 'foil', label: 'Foil' },
  { value: 'freestyle', label: 'Freestyle' },
];

const SIZE_BUCKETS: Array<{ value: SizeBucket; label: string }> = [
  { value: 'all', label: 'Any size' },
  { value: 'small', label: '≤ 7m' },
  { value: 'mid', label: '8–10m' },
  { value: 'large', label: '11–13.5m' },
  { value: 'lightwind', label: '14m+' },
];

const DISCIPLINE_LABEL: Record<DisciplineKey, string> = {
  freeride: 'Freeride',
  big_air: 'Big Air',
  wave: 'Wave',
  foil: 'Foil',
  freestyle: 'Freestyle',
};

function matchesSizeBucket(sizeM: number | null | undefined, bucket: SizeBucket): boolean {
  if (bucket === 'all') return true;
  if (typeof sizeM !== 'number') return false;
  if (bucket === 'small') return sizeM <= 7;
  if (bucket === 'mid') return sizeM > 7 && sizeM <= 10.5;
  if (bucket === 'large') return sizeM > 10.5 && sizeM <= 13.5;
  return sizeM > 13.5;
}

function currencySymbol(currency: string): string {
  if (currency === 'GBP') return '£';
  if (currency === 'EUR') return '€';
  return '$';
}

export default function DealsContent({
  deals,
  updatedAt,
  sources,
}: {
  deals: EnrichedUsedDeal[];
  updatedAt: string | null;
  sources: string[];
}) {
  const { searchParams, setSearchParams, clearSearchParams } = useUrlSearchParams();
  const [copied, setCopied] = useState(false);

  const query = searchParams.get('q') ?? '';
  const kiteSlugFilter = searchParams.get('kite') ?? '';
  const rawDisc = (searchParams.get('discipline') ?? 'all').replace(/-/g, '_');
  const discipline: DisciplineKey | 'all' = VALID_DISCIPLINES.has(rawDisc)
    ? (rawDisc as DisciplineKey)
    : 'all';
  const rawSize = searchParams.get('size') ?? 'all';
  const sizeBucket: SizeBucket = VALID_SIZE_BUCKETS.has(rawSize)
    ? (rawSize as SizeBucket)
    : 'all';
  const brand = searchParams.get('brand') ?? 'all';
  const shop = searchParams.get('shop') ?? 'all';
  const region = searchParams.get('region') ?? 'all';
  const rawSort = searchParams.get('sort') ?? 'savings';
  const sort: SortKey = VALID_SORTS.has(rawSort) ? (rawSort as SortKey) : 'savings';

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      setSearchParams((next) => {
        for (const [key, value] of Object.entries(updates)) {
          if (!value || value === 'all' || (key === 'sort' && value === 'savings')) {
            next.delete(key);
          } else {
            next.set(key, value);
          }
        }
      });
    },
    [setSearchParams],
  );

  const copyFilterLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted browser context.
    }
  };

  const brands = useMemo(() => [...new Set(deals.map((d) => d.brand))].sort(), [deals]);
  const shops = useMemo(() => [...new Set(deals.map((d) => d.shop))].sort(), [deals]);
  const regions = useMemo(() => [...new Set(deals.map((d) => d.region))].sort(), [deals]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = deals.filter((d) => {
      if (kiteSlugFilter && d.kite_slug !== kiteSlugFilter) return false;
      if (discipline !== 'all' && d.primaryDiscipline !== discipline) return false;
      if (!matchesSizeBucket(d.size_m, sizeBucket)) return false;
      if (brand !== 'all' && d.brand !== brand) return false;
      if (shop !== 'all' && d.shop !== shop) return false;
      if (region !== 'all' && d.region !== region) return false;
      if (q) {
        const hay = `${d.brand} ${d.model} ${d.year} ${d.title} ${d.shop} ${d.size_m ?? ''}m`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === 'savings') {
        const sa = a.savingsPct ?? -1;
        const sb = b.savingsPct ?? -1;
        if (sb !== sa) return sb - sa;
        return a.price - b.price;
      }
      if (sort === 'price-low') return a.price - b.price;
      if (sort === 'price-high') return b.price - a.price;
      return (b.reviewRating ?? -1) - (a.reviewRating ?? -1) || a.price - b.price;
    });
  }, [deals, query, kiteSlugFilter, discipline, sizeBucket, brand, shop, region, sort]);

  const updatedLabel = updatedAt
    ? new Date(updatedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const hasActiveFilters =
    query.trim() !== '' ||
    kiteSlugFilter !== '' ||
    discipline !== 'all' ||
    sizeBucket !== 'all' ||
    brand !== 'all' ||
    shop !== 'all' ||
    region !== 'all' ||
    sort !== 'savings';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-2 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
            Used kite deals
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-foreground">
            {deals.length} inspected used kites in stock
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs text-muted">
            Pulled daily from shop used-gear feeds ({sources.join(', ')}). Deals never affect kite fit scores or rankings.
          </p>
        </div>
        <div className="text-left font-mono text-xs text-muted tabular-nums sm:text-right">
          <p>{filtered.length} shown</p>
          {updatedLabel && <p className="text-[11px] opacity-75">Updated {updatedLabel}</p>}
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-6 space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted">Discipline:</span>
            {DISCIPLINE_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                size="sm"
                variant={discipline === opt.value ? 'primary' : 'tertiary'}
                aria-pressed={discipline === opt.value}
                onPress={() => updateParams({ discipline: opt.value })}
                className="rounded-full px-3 text-xs font-semibold"
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted">Size:</span>
            {SIZE_BUCKETS.map((opt) => (
              <Button
                key={opt.value}
                size="sm"
                variant={sizeBucket === opt.value ? 'primary' : 'tertiary'}
                aria-pressed={sizeBucket === opt.value}
                onPress={() => updateParams({ size: opt.value })}
                className="rounded-full px-3 text-xs font-semibold"
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        <Separator />

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            type="search"
            variant="secondary"
            value={query}
            onChange={(e) => updateParams({ q: e.target.value || null })}
            placeholder="Search kite, size, shop..."
          />

          <select
            value={brand}
            onChange={(e) => updateParams({ brand: e.target.value })}
            aria-label="Filter by brand"
            className="min-h-10 rounded-xl border border-border bg-surface-secondary px-3 py-2 text-xs text-foreground"
          >
            <option value="all">All brands ({brands.length})</option>
            {brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <select
            value={shop}
            onChange={(e) => updateParams({ shop: e.target.value })}
            aria-label="Filter by shop"
            className="min-h-10 rounded-xl border border-border bg-surface-secondary px-3 py-2 text-xs text-foreground"
          >
            <option value="all">All shops ({shops.length})</option>
            {shops.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={region}
            onChange={(e) => updateParams({ region: e.target.value })}
            aria-label="Filter by region"
            className="min-h-10 rounded-xl border border-border bg-surface-secondary px-3 py-2 text-xs text-foreground"
          >
            <option value="all">All regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Sort deals"
            className="min-h-10 rounded-xl border border-border bg-surface-secondary px-3 py-2 text-xs font-semibold text-foreground"
          >
            <option value="savings">Biggest % off retail</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="rating">Highest rated kite</option>
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              size="sm"
              variant="ghost"
              onPress={copyFilterLink}
              className="rounded-full text-xs"
            >
              {copied ? 'Link copied ✓' : 'Copy filtered link'}
            </Button>
            <Button
              size="sm"
              variant="tertiary"
              onPress={clearSearchParams}
              className="rounded-full text-xs"
            >
              Clear filters
            </Button>
          </div>
        )}
      </Card>

      {/* Deal Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((deal) => {
            const sym = currencySymbol(deal.currency);
            const barLabel =
              deal.bar_type === 'high-y' ? 'High-Y' : deal.bar_type === 'low-v' ? 'Low-V' : 'High-Y / Low-V';

            return (
              <Card key={deal.id} className="flex flex-col p-5 transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted">
                      {deal.brand} · {deal.year}
                    </p>
                    <Link
                      href={`/kite/${deal.kite_slug}`}
                      className="mt-0.5 block truncate text-base font-bold text-foreground hover:text-accent"
                    >
                      {deal.model}
                    </Link>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <span className="block text-lg font-bold text-accent">
                      {sym}{Math.round(deal.price).toLocaleString()}
                    </span>
                    {deal.savingsPct !== null && deal.savingsPct >= 10 && (
                      <Chip size="sm" variant="soft" color="success" className="mt-0.5 rounded-full text-[10px] font-semibold">
                        {deal.savingsPct}% off new
                      </Chip>
                    )}
                  </div>
                </div>

                <p className="mt-2.5 line-clamp-2 text-xs text-muted">{deal.title}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {deal.size_m && (
                    <Chip size="sm" variant="soft" color="accent" className="rounded-full font-mono text-[11px] font-semibold">
                      {deal.size_m}m
                    </Chip>
                  )}
                  <Chip size="sm" variant="soft" className="rounded-full text-[11px]">
                    {deal.condition}
                  </Chip>
                  <Chip size="sm" variant="soft" className="rounded-full text-[11px]">
                    {DISCIPLINE_LABEL[deal.primaryDiscipline]}
                  </Chip>
                  <Chip size="sm" variant="soft" className="rounded-full text-[11px]">
                    {barLabel}
                  </Chip>
                  {deal.aluula && (
                    <Chip size="sm" variant="soft" color="accent" className="rounded-full text-[11px] font-semibold">
                      Aluula
                    </Chip>
                  )}
                  {deal.brainchild && (
                    <Chip size="sm" variant="secondary" className="rounded-full text-[11px] font-semibold">
                      Brainchild
                    </Chip>
                  )}
                </div>

                <Separator className="my-3.5" />

                <div className="flex items-center justify-between text-xs text-muted">
                  <span>
                    {deal.shop} · {deal.region}
                  </span>
                  {deal.reviewRating !== null ? (
                    <span className="font-mono tabular-nums">
                      <strong className="text-foreground">{deal.reviewRating.toFixed(1)}</strong>/5 ({deal.reviewCount})
                    </span>
                  ) : (
                    <span>No reviews yet</span>
                  )}
                </div>

                <div className="mt-4 flex gap-2 pt-1">
                  <a
                    href={deal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      track('used_deal_clicked', {
                        slug: deal.kite_slug,
                        shop: deal.shop,
                        price: deal.price,
                        source: 'deals_page',
                      });
                      track('retailer_outbound_click', {
                        kite_slug: deal.kite_slug,
                        brand: deal.brand,
                        source_page: 'deals',
                      });
                    }}
                    className="button button--sm button--primary flex-1 rounded-xl text-center font-semibold"
                  >
                    View at {deal.shop} →
                  </a>
                  <Link
                    href={`/kite/${deal.kite_slug}`}
                    className="button button--sm button--tertiary rounded-xl font-semibold"
                  >
                    Specs
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="py-14 text-center text-sm text-muted">
          No in-stock used kites match those filters right now.
        </Card>
      )}

      {/* Peer-to-peer fallback */}
      <Card className="mt-10 p-5">
        <h2 className="text-sm font-bold text-foreground">Looking for a specific size not listed above?</h2>
        <p className="mt-1 text-xs text-muted">
          Open any kite page for pre-filtered searches on KiteSwap, Kitesurf Marketplace, eBay Kitesurfing, and REAL Watersports Used, or browse the major marketplaces directly:
        </p>
        <div className="mt-3.5 flex flex-wrap gap-2">
          {[
            { name: 'KiteSwap', url: 'https://shopkiteswap.com/browse?sport=kiteboarding&gear=kite', region: 'US' },
            { name: 'Kitesurf Marketplace', url: 'https://kitesurfmarketplace.com/', region: 'Global' },
            { name: 'eBay Kitesurfing (Used)', url: 'https://www.ebay.com/sch/114264/i.html?LH_ItemCondition=3000', region: 'Global' },
            { name: 'REAL Watersports Used', url: 'https://www.realwatersports.com/collections/used-kites', region: 'US' },
          ].map((m) => (
            <a
              key={m.name}
              href={m.url}
              target="_blank"
              rel="noopener noreferrer"
              className="button button--sm button--tertiary rounded-full text-xs font-semibold"
            >
              <span>{m.name}</span>
              <span className="text-[10px] opacity-70">· {m.region}</span>
              <span aria-hidden>→</span>
            </a>
          ))}
        </div>
      </Card>
    </div>
  );
}
