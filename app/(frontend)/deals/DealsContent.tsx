'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { track } from '@vercel/analytics/react';
import type { BarType, DisciplineKey } from '@/lib/types';
import type { UsedDeal } from '@/lib/usedDeals';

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
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);

  const query = searchParams.get('q') ?? '';
  const rawDisc = searchParams.get('discipline') ?? 'all';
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
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === 'all' || (key === 'sort' && value === 'savings')) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [searchParams, router, pathname],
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

  const brands = useMemo(
    () => [...new Set(deals.map((d) => d.brand))].sort(),
    [deals],
  );
  const shops = useMemo(
    () => [...new Set(deals.map((d) => d.shop))].sort(),
    [deals],
  );
  const regions = useMemo(
    () => [...new Set(deals.map((d) => d.region))].sort(),
    [deals],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = deals.filter((d) => {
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
  }, [deals, query, discipline, sizeBucket, brand, shop, region, sort]);

  const updatedLabel = updatedAt
    ? new Date(updatedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const hasActiveFilters =
    query.trim() !== '' ||
    discipline !== 'all' ||
    sizeBucket !== 'all' ||
    brand !== 'all' ||
    shop !== 'all' ||
    region !== 'all' ||
    sort !== 'savings';

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6 flex flex-col gap-2 border-b border-gray-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ocean">
            Used kite deals
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate">
            {deals.length} inspected used kites in stock
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs text-gray-500">
            Pulled daily from shop used-gear feeds ({sources.join(', ')}). Deals never affect kite fit scores or rankings.
          </p>
        </div>
        <div className="text-left sm:text-right font-mono text-xs text-gray-500 tabular-nums">
          <p>{filtered.length} shown</p>
          {updatedLabel && <p className="text-[11px] text-gray-400">Updated {updatedLabel}</p>}
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 space-y-3 border border-gray-200 bg-card p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-gray-500">Discipline:</span>
            {DISCIPLINE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={discipline === opt.value}
                onClick={() => updateParams({ discipline: opt.value })}
                className={`min-h-8 border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  discipline === opt.value
                    ? 'border-ocean bg-ocean text-white'
                    : 'border-gray-200 bg-surface text-gray-600 hover:border-gray-400 hover:text-slate'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-gray-500">Size:</span>
            {SIZE_BUCKETS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={sizeBucket === opt.value}
                onClick={() => updateParams({ size: opt.value })}
                className={`min-h-8 border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  sizeBucket === opt.value
                    ? 'border-ocean bg-ocean text-white'
                    : 'border-gray-200 bg-surface text-gray-600 hover:border-gray-400 hover:text-slate'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2 border-t border-gray-200 pt-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            value={query}
            onChange={(e) => updateParams({ q: e.target.value || null })}
            placeholder="Search kite, size, shop..."
            className="min-h-10 border border-gray-200 bg-surface px-3 py-2 text-xs text-slate placeholder:text-gray-400"
          />

          <select
            value={brand}
            onChange={(e) => updateParams({ brand: e.target.value })}
            aria-label="Filter by brand"
            className="min-h-10 border border-gray-200 bg-surface px-3 py-2 text-xs text-slate"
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
            className="min-h-10 border border-gray-200 bg-surface px-3 py-2 text-xs text-slate"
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
            className="min-h-10 border border-gray-200 bg-surface px-3 py-2 text-xs text-slate"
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
            className="min-h-10 border border-gray-200 bg-surface px-3 py-2 text-xs font-semibold text-slate"
          >
            <option value="savings">Biggest % off retail</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="rating">Highest rated kite</option>
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={copyFilterLink}
              className="text-xs font-semibold text-gray-600 hover:text-ocean hover:underline"
            >
              {copied ? 'Link copied ✓' : 'Copy filtered link'}
            </button>
            <button
              type="button"
              onClick={() => router.replace(pathname, { scroll: false })}
              className="text-xs font-semibold text-ocean hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Deal Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((deal) => {
            const sym = currencySymbol(deal.currency);
            const barLabel =
              deal.bar_type === 'high-y' ? 'High-Y' : deal.bar_type === 'low-v' ? 'Low-V' : 'High-Y / Low-V';

            return (
              <article
                key={deal.id}
                className="flex flex-col border border-gray-200 bg-card p-4 transition-colors hover:border-ocean"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-500">
                      {deal.brand} · {deal.year}
                    </p>
                    <Link
                      href={`/kite/${deal.kite_slug}`}
                      className="mt-0.5 block truncate text-base font-bold text-slate hover:text-ocean"
                    >
                      {deal.model}
                    </Link>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <span className="block text-lg font-bold text-ocean">
                      {sym}{Math.round(deal.price).toLocaleString()}
                    </span>
                    {deal.savingsPct !== null && deal.savingsPct >= 10 && (
                      <span className="block text-[11px] font-semibold text-emerald-700">
                        {deal.savingsPct}% off new
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-2 line-clamp-2 text-xs text-gray-600">{deal.title}</p>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                  {deal.size_m && (
                    <span className="border border-ocean/40 bg-ocean-light px-1.5 py-0.5 font-mono font-semibold text-ocean">
                      {deal.size_m}m
                    </span>
                  )}
                  <span className="border border-gray-200 bg-surface px-1.5 py-0.5 font-medium text-slate">
                    {deal.condition}
                  </span>
                  <span className="border border-gray-200 bg-surface px-1.5 py-0.5 text-gray-600">
                    {DISCIPLINE_LABEL[deal.primaryDiscipline]}
                  </span>
                  <span className="border border-gray-200 bg-surface px-1.5 py-0.5 text-gray-600">
                    {barLabel}
                  </span>
                  {deal.aluula && (
                    <span className="border border-ocean/30 bg-ocean-light px-1.5 py-0.5 font-semibold text-ocean">
                      Aluula
                    </span>
                  )}
                  {deal.brainchild && (
                    <span className="border border-gray-300 bg-surface px-1.5 py-0.5 font-semibold text-slate">
                      Brainchild
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-xs text-gray-500">
                  <span>
                    {deal.shop} · {deal.region}
                  </span>
                  {deal.reviewRating !== null ? (
                    <span className="font-mono tabular-nums">
                      <strong className="text-slate">{deal.reviewRating.toFixed(1)}</strong>/5 ({deal.reviewCount})
                    </span>
                  ) : (
                    <span className="text-gray-400">No reviews yet</span>
                  )}
                </div>

                <div className="mt-3 flex gap-2 pt-1">
                  <a
                    href={deal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      track('used_deal_clicked', {
                        slug: deal.kite_slug,
                        shop: deal.shop,
                        price: deal.price,
                        source: 'deals_page',
                      })
                    }
                    className="flex-1 border border-ocean bg-ocean px-3 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-ocean-dark"
                  >
                    View at {deal.shop} →
                  </a>
                  <Link
                    href={`/kite/${deal.kite_slug}`}
                    className="border border-gray-300 bg-surface px-3 py-2 text-xs font-semibold text-slate transition-colors hover:border-ocean hover:text-ocean"
                  >
                    Specs
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="border border-gray-200 bg-card py-14 text-center text-sm text-gray-500">
          No in-stock used kites match those filters right now.
        </div>
      )}

      {/* Peer-to-peer fallback */}
      <div className="mt-10 border border-gray-200 bg-card p-5">
        <h2 className="text-sm font-bold text-slate">Looking for a specific size not listed above?</h2>
        <p className="mt-1 text-xs text-gray-500">
          Open any kite page for pre-filtered searches on KiteSwap, Kitesurf Marketplace, eBay Kitesurfing, and REAL Watersports Used, or browse the major marketplaces directly:
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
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
              className="inline-flex items-center gap-1 border border-gray-200 bg-surface px-3 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:border-ocean hover:text-ocean"
            >
              <span>{m.name}</span>
              <span className="text-[10px] text-gray-400">· {m.region}</span>
              <span aria-hidden>→</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
