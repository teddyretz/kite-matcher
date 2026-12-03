'use client';

import { useCallback, useMemo, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { track } from '@vercel/analytics/react';
import type { Kite } from '@/lib/types';
import { analyzeMixedQuiver, type BoardType } from '@/lib/matcher';
import type { UsedDeal } from '@/lib/usedDeals';

interface QuiverSlotInput {
  slug: string;
  sizeM: number;
}

const AXIS_MIN = 8;
const AXIS_MAX = 42;
const BAR_COLORS = ['bg-ocean', 'bg-slate', 'bg-sand'] as const;
const VALID_BOARDS = new Set<BoardType>(['twin-tip', 'surfboard', 'hydrofoil']);

const PRESETS: Array<{
  label: string;
  note: string;
  board: BoardType;
  items: QuiverSlotInput[];
}> = [
  {
    label: 'All-round freeride + big air (Low-V)',
    note: '12m Reach + 9m Orbit',
    board: 'twin-tip',
    items: [
      { slug: 'north-reach-2025', sizeM: 12 },
      { slug: 'north-orbit-2026', sizeM: 9 },
    ],
  },
  {
    label: 'Freeride + wave (High-Y)',
    note: '11m Evo SLS + 8m Neo SLS',
    board: 'surfboard',
    items: [
      { slug: 'duotone-evo-sls-2026', sizeM: 11 },
      { slug: 'duotone-neo-sls-2026', sizeM: 8 },
    ],
  },
  {
    label: '3-kite full wind range (High-Y)',
    note: '13m Juice + 9m Rebel SLS + 7m Rebel SLS',
    board: 'twin-tip',
    items: [
      { slug: 'duotone-juice-2026', sizeM: 13 },
      { slug: 'duotone-rebel-sls-2026', sizeM: 9 },
      { slug: 'duotone-rebel-sls-2026', sizeM: 7 },
    ],
  },
  {
    label: 'Light-wind foil + twin-tip (Low-V)',
    note: '11m Ghost V4 + 8m Code V2',
    board: 'hydrofoil',
    items: [
      { slug: 'slingshot-ghost-v4-2026', sizeM: 11 },
      { slug: 'slingshot-code-v2-2025', sizeM: 8 },
    ],
  },
];

function closestAvailableSize(kite: Kite, target: number): number {
  if (kite.sizes.includes(target)) return target;
  if (kite.sizes.length === 0) return target;
  return [...kite.sizes].sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
}

function barLabel(barType: Kite['bar_type']): string {
  if (barType === 'high-y') return 'High-Y';
  if (barType === 'low-v') return 'Low-V';
  return 'High-Y / Low-V';
}

function currencySymbol(currency: string): string {
  if (currency === 'GBP') return '£';
  if (currency === 'EUR') return '€';
  return '$';
}

export default function QuiverBuilderClient({
  kites,
  usedDeals,
}: {
  kites: Kite[];
  usedDeals: UsedDeal[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);

  const bySlug = useMemo(() => new Map(kites.map((k) => [k.slug, k])), [kites]);

  const kitesByBrand = useMemo(() => {
    const groups: Record<string, Kite[]> = {};
    const sorted = [...kites].sort((a, b) =>
      `${a.brand} ${a.model} ${b.year}`.localeCompare(`${b.brand} ${b.model} ${a.year}`),
    );
    for (const k of sorted) {
      (groups[k.brand] ??= []).push(k);
    }
    return groups;
  }, [kites]);

  const defaultItems = useMemo<QuiverSlotInput[]>(() => {
    const preset = PRESETS[0].items
      .map((item) => {
        const kite = bySlug.get(item.slug);
        if (!kite) return null;
        return { slug: kite.slug, sizeM: closestAvailableSize(kite, item.sizeM) };
      })
      .filter((x): x is QuiverSlotInput => x !== null);
    if (preset.length >= 2) return preset;
    return kites.slice(0, 2).map((k, idx) => ({
      slug: k.slug,
      sizeM: closestAvailableSize(k, idx === 0 ? 12 : 9),
    }));
  }, [bySlug, kites]);

  const items = useMemo<QuiverSlotInput[]>(() => {
    const raw = searchParams.get('k');
    if (!raw) return defaultItems;
    const parsed = raw
      .split(',')
      .slice(0, 3)
      .map((part) => {
        const [slug, sizeStr] = part.split(':');
        const kite = bySlug.get(slug);
        if (!kite) return null;
        const sizeNum = Number(sizeStr);
        const sizeM =
          Number.isFinite(sizeNum) && sizeNum > 0
            ? closestAvailableSize(kite, sizeNum)
            : closestAvailableSize(kite, 10);
        return { slug: kite.slug, sizeM };
      })
      .filter((x): x is QuiverSlotInput => x !== null);
    return parsed.length > 0 ? parsed : defaultItems;
  }, [searchParams, bySlug, defaultItems]);

  const riderWeightKg = useMemo(() => {
    const raw = Number(searchParams.get('w'));
    if (!Number.isFinite(raw) || raw < 50 || raw > 120) return 80;
    return Math.round(raw);
  }, [searchParams]);

  const boardType = useMemo<BoardType>(() => {
    const raw = searchParams.get('b') as BoardType | null;
    return raw && VALID_BOARDS.has(raw) ? raw : 'twin-tip';
  }, [searchParams]);

  const syncUrl = useCallback(
    (nextItems: QuiverSlotInput[], nextWeight: number, nextBoard: BoardType) => {
      const next = new URLSearchParams();
      next.set(
        'k',
        nextItems.map((i) => `${i.slug}:${i.sizeM}`).join(','),
      );
      if (nextWeight !== 80) next.set('w', String(nextWeight));
      if (nextBoard !== 'twin-tip') next.set('b', nextBoard);
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [pathname, router],
  );

  const entries = useMemo(() => {
    return items
      .map((item) => {
        const kite = bySlug.get(item.slug);
        if (!kite) return null;
        return { kite, sizeM: item.sizeM };
      })
      .filter((x): x is { kite: Kite; sizeM: number } => x !== null);
  }, [items, bySlug]);

  const analysis = useMemo(
    () => analyzeMixedQuiver(entries, riderWeightKg, boardType),
    [entries, riderWeightKg, boardType],
  );

  const matchingDeals = useMemo(() => {
    const slugSizes = new Map<string, Set<number>>();
    for (const item of items) {
      let set = slugSizes.get(item.slug);
      if (!set) {
        set = new Set<number>();
        slugSizes.set(item.slug, set);
      }
      set.add(item.sizeM);
    }

    return usedDeals
      .filter((d) => slugSizes.has(d.kite_slug))
      .map((d) => ({
        deal: d,
        exactSize: typeof d.size_m === 'number' && (slugSizes.get(d.kite_slug)?.has(d.size_m) ?? false),
      }))
      .sort((a, b) => Number(b.exactSize) - Number(a.exactSize) || a.deal.price - b.deal.price);
  }, [items, usedDeals]);

  const totalRetail = useMemo(
    () => entries.reduce((sum, e) => sum + e.kite.price_new, 0),
    [entries],
  );

  const updateSlot = (index: number, nextSlug: string, nextSize?: number) => {
    const kite = bySlug.get(nextSlug);
    if (!kite) return;
    const sizeM = closestAvailableSize(kite, nextSize ?? items[index].sizeM);
    const updated = items.map((item, i) => (i === index ? { slug: kite.slug, sizeM } : item));
    syncUrl(updated, riderWeightKg, boardType);
  };

  const addThirdKite = () => {
    if (items.length >= 3) return;
    const baseKite = bySlug.get(items[items.length - 1].slug) ?? kites[0];
    if (!baseKite) return;
    const smallestCurrent = Math.min(...items.map((i) => i.sizeM));
    const smaller = [...baseKite.sizes].reverse().find((s) => s < smallestCurrent);
    const nextSize = smaller ?? closestAvailableSize(baseKite, 7);
    syncUrl([...items, { slug: baseKite.slug, sizeM: nextSize }], riderWeightKg, boardType);
  };

  const removeSlot = (index: number) => {
    if (items.length <= 1) return;
    syncUrl(
      items.filter((_, i) => i !== index),
      riderWeightKg,
      boardType,
    );
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    const resolved = preset.items
      .map((item) => {
        const kite = bySlug.get(item.slug);
        if (!kite) return null;
        return { slug: kite.slug, sizeM: closestAvailableSize(kite, item.sizeM) };
      })
      .filter((x): x is QuiverSlotInput => x !== null);
    if (resolved.length > 0) {
      syncUrl(resolved, riderWeightKg, preset.board);
    }
  };

  const copyQuiverLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable.
    }
  };

  const span = AXIS_MAX - AXIS_MIN;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6 flex flex-col gap-3 border-b border-gray-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ocean">
            Mixed-model quiver builder
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate">
            Plan your 2- or 3-kite quiver
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs text-gray-500">
            Mix any models and sizes to check High-Y vs. Low-V bar compatibility, wind-range overlap for your weight, and used kites in stock right now.
          </p>
        </div>
        <button
          type="button"
          onClick={copyQuiverLink}
          className="min-h-9 self-start border border-ocean bg-ocean-light px-3 py-1.5 text-xs font-semibold text-ocean hover:bg-ocean hover:text-white sm:self-auto"
        >
          {copied ? 'Quiver link copied ✓' : 'Copy quiver link'}
        </button>
      </div>

      {/* Quick Presets */}
      <div className="mb-6">
        <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-500">
          Starter quivers
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="border border-gray-200 bg-card p-3 text-left transition-colors hover:border-ocean"
            >
              <p className="text-xs font-bold text-slate">{preset.label}</p>
              <p className="mt-0.5 font-mono text-[11px] text-gray-500">{preset.note}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* Left: Rider + Kite Pickers */}
        <div className="space-y-4">
          <section className="border border-gray-200 bg-card p-4 sm:p-5">
            <h2 className="mb-3 text-sm font-bold text-slate">Rider &amp; board</h2>
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label htmlFor="quiver-weight" className="text-gray-500">Rider weight</label>
                  <span className="font-mono font-semibold tabular-nums text-slate">
                    {riderWeightKg} kg ({Math.round(riderWeightKg * 2.20462)} lb)
                  </span>
                </div>
                <input
                  id="quiver-weight"
                  type="range"
                  min={50}
                  max={120}
                  step={1}
                  value={riderWeightKg}
                  onChange={(e) => syncUrl(items, Number(e.target.value), boardType)}
                  className="w-full"
                  style={{ '--range-pct': `${((riderWeightKg - 50) / (120 - 50)) * 100}%` } as CSSProperties}
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(['twin-tip', 'surfboard', 'hydrofoil'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={boardType === b}
                    onClick={() => syncUrl(items, riderWeightKg, b)}
                    className={`min-h-9 border py-1.5 text-xs font-semibold capitalize transition-colors ${
                      boardType === b
                        ? 'border-ocean bg-ocean text-white'
                        : 'border-gray-200 bg-surface text-gray-600 hover:border-gray-400'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="border border-gray-200 bg-card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate">Your kites ({items.length}/3)</h2>
              {items.length < 3 && (
                <button
                  type="button"
                  onClick={addThirdKite}
                  className="min-h-8 border border-ocean bg-ocean-light px-2.5 py-1 text-xs font-semibold text-ocean hover:bg-ocean hover:text-white"
                >
                  + Add kite
                </button>
              )}
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => {
                const kite = bySlug.get(item.slug);
                if (!kite) return null;
                return (
                  <div
                    key={`${idx}-${item.slug}`}
                    className="border border-gray-200 bg-surface p-3"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                        Kite #{idx + 1} · {barLabel(kite.bar_type)}
                      </span>
                      <div className="flex items-center gap-3 text-xs">
                        <Link
                          href={`/kite/${kite.slug}`}
                          className="font-semibold text-ocean hover:underline"
                        >
                          Specs →
                        </Link>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSlot(idx)}
                            className="text-gray-400 hover:text-sand"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-[1fr_6.5rem]">
                      <select
                        aria-label={`Select kite #${idx + 1}`}
                        value={kite.slug}
                        onChange={(e) => updateSlot(idx, e.target.value)}
                        className="min-h-10 w-full border border-gray-200 bg-card px-2.5 py-2 text-xs font-semibold text-slate"
                      >
                        {Object.entries(kitesByBrand).map(([brand, list]) => (
                          <optgroup key={brand} label={brand}>
                            {list.map((k) => (
                              <option key={k.slug} value={k.slug}>
                                {k.model} ({k.year}) · {barLabel(k.bar_type)}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>

                      <select
                        aria-label={`Select size for kite #${idx + 1}`}
                        value={item.sizeM}
                        onChange={(e) => updateSlot(idx, kite.slug, Number(e.target.value))}
                        className="min-h-10 w-full border border-gray-200 bg-card px-2.5 py-2 font-mono text-xs font-bold text-ocean"
                      >
                        {kite.sizes.map((s) => (
                          <option key={s} value={s}>
                            {s}m
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Bar Compatibility + Combined Wind Overlap */}
        <div className="space-y-4">
          {/* Bar Compatibility Check */}
          <section
            className={`border p-4 sm:p-5 ${
              analysis.barCompatibility.status === 'compatible'
                ? 'border-emerald-300 bg-card'
                : 'border-amber-400 bg-card'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate">Bar compatibility</h2>
              <span
                className={`border px-2 py-0.5 text-[11px] font-semibold ${
                  analysis.barCompatibility.status === 'compatible'
                    ? 'border-emerald-300 text-emerald-700'
                    : 'border-amber-400 text-amber-700'
                }`}
              >
                {analysis.barCompatibility.status === 'compatible' ? '1 bar works' : '2 bars needed'}
              </span>
            </div>
            <p className="mt-2 text-xs text-gray-600">{analysis.barCompatibility.message}</p>
          </section>

          {/* Wind Coverage & Overlap */}
          <section className="border border-gray-200 bg-card p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold text-slate">Wind coverage &amp; overlap</h2>
              <span className="border border-ocean bg-ocean-light px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-ocean">
                {analysis.coveredLow}–{analysis.coveredHigh} kt total
              </span>
            </div>

            <div className="space-y-3">
              {analysis.slots.map((slot, idx) => {
                const leftPct = Math.max(0, Math.min(100, ((slot.windLow - AXIS_MIN) / span) * 100));
                const rightPct = Math.max(
                  leftPct + 4,
                  Math.min(100, ((slot.windHigh - AXIS_MIN) / span) * 100),
                );
                const color = BAR_COLORS[idx % BAR_COLORS.length];

                return (
                  <div key={`${slot.slug}-${slot.size}-${idx}`} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-slate">
                        <span className="font-mono font-bold text-ocean">{slot.size}m</span>{' '}
                        {slot.brand} {slot.model}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-gray-600">
                        {slot.windLow}–{slot.windHigh} kt
                      </span>
                    </div>
                    <div className="relative h-4 overflow-hidden bg-gray-100">
                      <div
                        className={`absolute inset-y-0.5 ${color}`}
                        style={{
                          left: `${leftPct}%`,
                          width: `${Math.max(4, rightPct - leftPct)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-2 flex justify-between font-mono text-[10px] text-gray-400">
              <span>8 kt</span>
              <span>16</span>
              <span>24</span>
              <span>32</span>
              <span>42 kt</span>
            </div>

            {analysis.transitions.length > 0 && (
              <div className="mt-4 space-y-1.5 border-t border-gray-200 pt-3 text-xs">
                {analysis.transitions.map((t, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2">
                    <span className="text-gray-600">
                      {t.largerSize}m → {t.smallerSize}m transition
                    </span>
                    {t.overlapKnots >= 2 ? (
                      <span className="font-mono font-semibold text-emerald-700">
                        +{t.overlapKnots} kt overlap
                      </span>
                    ) : t.overlapKnots >= 0 ? (
                      <span className="font-mono font-semibold text-ocean">
                        Tight ({t.overlapKnots} kt overlap)
                      </span>
                    ) : (
                      <span className="font-mono font-semibold text-amber-700">
                        {Math.abs(t.overlapKnots)} kt wind gap
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-3 text-xs text-gray-500">
              <span>Estimated new retail total</span>
              <span className="font-mono text-sm font-bold tabular-nums text-slate">
                ${totalRetail.toLocaleString()}
              </span>
            </div>
          </section>
        </div>
      </div>

      {/* Matching Used Deals */}
      <section className="mt-8 border border-gray-200 bg-card p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate">
              Used kites in stock matching this quiver ({matchingDeals.length})
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              Live listings from our daily shop feed. Exact size matches appear first.
            </p>
          </div>
          <Link href="/deals" className="text-xs font-semibold text-ocean hover:underline">
            Browse all used deals →
          </Link>
        </div>

        {matchingDeals.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {matchingDeals.slice(0, 6).map(({ deal, exactSize }) => (
              <a
                key={deal.id}
                href={deal.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  track('used_deal_clicked', {
                    slug: deal.kite_slug,
                    shop: deal.shop,
                    price: deal.price,
                    source: 'quiver_builder',
                  })
                }
                className="flex flex-col justify-between border border-gray-200 bg-surface p-3 transition-colors hover:border-ocean"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-2 text-xs font-semibold text-slate">{deal.title}</p>
                    <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-ocean">
                      {currencySymbol(deal.currency)}
                      {Math.round(deal.price).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-gray-500">
                    {deal.shop} · {deal.region}
                    {deal.size_m ? ` · ${deal.size_m}m` : ''} · {deal.condition}
                  </p>
                </div>
                {exactSize && (
                  <span className="mt-2 inline-block self-start border border-emerald-300 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Exact size match
                  </span>
                )}
              </a>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            No current shop listings for these exact models right now. Check each kite page for pre-filtered KiteSwap and eBay searches, or browse all{' '}
            <Link href="/deals" className="font-semibold text-ocean hover:underline">
              in-stock used kites
            </Link>
            .
          </p>
        )}
      </section>
    </div>
  );
}
