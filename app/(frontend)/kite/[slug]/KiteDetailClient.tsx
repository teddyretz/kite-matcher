'use client';

import { useMemo, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { track } from '@vercel/analytics/react';
import type { DisciplineKey, Kite, ReviewEntry } from '@/lib/types';
import { getRelatedKites, recommendKiteSizeRange, recommendQuiver, type BoardType } from '@/lib/matcher';
import { retailerSearchUrls } from '@/lib/retailers';
import { usedMarketplaceLinks, type UsedDeal } from '@/lib/usedDeals';
import { brandSlug } from '@/lib/seo';
import { getMatchupsForKite } from '@/lib/matchups';
import StructuredReview from '@/components/StructuredReview';
import YouTubeReviews from '@/components/YouTubeReviews';
import OwnerReports from '@/components/OwnerReports';
import KiteCard, { type KiteCardUsedDealSummary } from '@/components/KiteCard';
import UserReviews from '@/components/UserReviews';
import { normalizeBuyLink } from '@/lib/buyLinks';
import {
  sourceIndependenceLabel,
  sourceIndependenceTier,
  sourceMixLabel,
} from '@/lib/reviewers';

const DISCIPLINE_ROWS: Array<{ key: DisciplineKey; label: string }> = [
  { key: 'freeride', label: 'Freeride' },
  { key: 'big_air', label: 'Big Air' },
  { key: 'wave', label: 'Wave' },
  { key: 'foil', label: 'Foil' },
  { key: 'freestyle', label: 'Freestyle' },
];

const QUIVER_AXIS_MIN = 8;
const QUIVER_AXIS_MAX = 40;
const QUIVER_BAR_COLORS = ['bg-ocean', 'bg-slate', 'bg-sand'] as const;

type SizePlannerMode = 'single' | 'quiver-2' | 'quiver-3';

function buyLinkTypeMeta(type?: 'direct_product' | 'search_fallback') {
  if (type === 'direct_product') return { badge: 'Direct', detail: 'Product page' };
  return { badge: 'Search', detail: 'Retailer search' };
}

export default function KiteDetailClient({
  kite,
  allKites,
  usedDeals = [],
  usedDealSummaries = {},
}: {
  kite: Kite;
  allKites: Kite[];
  usedDeals?: UsedDeal[];
  usedDealSummaries?: Record<string, KiteCardUsedDealSummary>;
}) {
  const related = getRelatedKites(kite, allKites, 3);
  const matchups = useMemo(() => getMatchupsForKite(kite.slug), [kite.slug]);
  const bySlug = useMemo(() => new Map(allKites.map((k) => [k.slug, k])), [allKites]);
  const youtubeReviews = (kite.reviews ?? []).filter(
    (r): r is Extract<ReviewEntry, { source: 'youtube' }> => r.source === 'youtube',
  );
  const forumReports = (kite.reviews ?? []).filter(
    (r): r is Extract<ReviewEntry, { source: 'forum' }> => r.source === 'forum',
  );
  const [imgError, setImgError] = useState(false);
  const [filterUsedBySize, setFilterUsedBySize] = useState(false);

  // Interactive rider-weight kite size & quiver estimator
  const [sizeMode, setSizeMode] = useState<SizePlannerMode>('single');
  const [riderWeightKg, setRiderWeightKg] = useState(80);
  const [windKnots, setWindKnots] = useState(
    Math.round((kite.wind_range_low + kite.wind_range_high) / 2),
  );
  const [windMin, setWindMin] = useState(
    Math.max(10, Math.min(20, kite.wind_range_low + 1)),
  );
  const [windMax, setWindMax] = useState(
    Math.max(24, Math.min(35, kite.wind_range_high - 2)),
  );
  const [boardType, setBoardType] = useState<BoardType>(
    kite.canopy_shape === 'foil' ? 'hydrofoil' : 'twin-tip',
  );

  const sizeRec = useMemo(
    () => recommendKiteSizeRange(kite, riderWeightKg, windKnots, boardType),
    [kite, riderWeightKg, windKnots, boardType],
  );

  const quiverRec = useMemo(
    () =>
      recommendQuiver(
        kite,
        riderWeightKg,
        windMin,
        windMax,
        boardType,
        sizeMode === 'quiver-3' ? 3 : 2,
      ),
    [kite, riderWeightKg, windMin, windMax, boardType, sizeMode],
  );

  const usedLinks = useMemo(
    () => usedMarketplaceLinks(kite, filterUsedBySize ? sizeRec.minSize : undefined),
    [kite, filterUsedBySize, sizeRec.minSize],
  );

  const evidenceSources = kite.structured_review?.sources ?? [];
  const evidenceLabel = sourceMixLabel(evidenceSources);
  const independenceTier = sourceIndependenceTier(evidenceSources);
  const independenceLabel = sourceIndependenceLabel(evidenceSources);

  const specs = [
    ['Canopy Shape', kite.canopy_shape.toUpperCase()],
    ['Aspect Ratio', kite.aspect_ratio.replace('-', ' ')],
    ['Struts', kite.strut_count === 0 ? 'Strutless' : String(kite.strut_count)],
    ['Bar System', kite.bar_type === 'high-y' ? 'High-Y' : kite.bar_type === 'low-v' ? 'Low-V' : 'High-Y / Low-V'],
    ['Bar Pressure', kite.bar_pressure],
    ['Flying Style', kite.flying_style.replace(/-/g, ' ')],
    ['Turning Speed', kite.turning_speed],
    ['Low-End Power', `${kite.low_end_power}/10`],
    ['Depower Range', `${kite.depower_range}/10`],
    ['Relaunch', kite.relaunch],
    ['Wind Range', `${kite.wind_range_low}–${kite.wind_range_high} kt`],
    ['Sizes', `${kite.sizes.join(', ')}m`],
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="mb-5 font-mono text-xs text-gray-500">
        <Link href="/kites" className="hover:text-ocean">Index</Link>
        <span className="mx-2">/</span>
        <Link href={`/brand/${brandSlug(kite.brand)}`} className="hover:text-ocean">{kite.brand}</Link>
        <span className="mx-2">/</span>
        <span className="text-slate">{kite.model} {kite.year}</span>
      </nav>

      {/* Hero */}
      <div className="mb-6 border border-gray-200 bg-card">
        <div className="grid md:grid-cols-2">
          <div className="relative h-56 sm:h-64 md:h-auto md:min-h-[320px] border-b md:border-b-0 md:border-r border-gray-200 bg-gray-50 overflow-hidden">
            {imgError ? (
              <div className="absolute inset-0 flex items-center justify-center font-mono text-sm text-gray-400">
                {kite.brand} {kite.model}
              </div>
            ) : (
              <Image
                src={`/kites/${kite.slug}.jpg`}
                alt={`${kite.brand} ${kite.model} ${kite.year} kite`}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
                onError={() => setImgError(true)}
              />
            )}
          </div>
          <div className="p-6">
            <p className="text-xs font-semibold text-ocean">
              {kite.brand} · {kite.year}
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate sm:text-4xl">
              {kite.model}
            </h1>

            <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
              {kite.teds_pick && (
                <span className="border border-sand bg-sand-light px-2 py-0.5 font-semibold text-sand">
                  Ted&apos;s Pick
                </span>
              )}
              <span className="border border-gray-200 bg-surface px-2 py-0.5 font-semibold uppercase text-slate">
                {kite.canopy_shape}
              </span>
              {kite.aluula && (
                <span className="border border-ocean/40 bg-ocean-light px-2 py-0.5 font-semibold text-ocean">
                  Aluula
                </span>
              )}
              {kite.brainchild && (
                <span className="border border-gray-300 bg-surface px-2 py-0.5 font-semibold text-slate">
                  Brainchild
                </span>
              )}
              {kite.style_tags.map((tag) => (
                <span key={tag} className="border border-gray-200 bg-surface px-2 py-0.5 text-gray-600">
                  {tag}
                </span>
              ))}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-gray-600">{kite.summary}</p>
            <p className="mt-3 text-xs text-gray-500">
              <strong className="text-slate">Best for:</strong> {kite.best_for}
            </p>

            {kite.structured_review && (
              <div className="mt-5 border border-gray-200 bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-ocean">
                      Review verdict
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate">
                      {kite.structured_review.rec_blurb}
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono">
                    <span className="text-2xl font-bold tabular-nums text-slate">
                      {kite.structured_review.rating.toFixed(1)}
                    </span>
                    <span className="block text-[10px] text-gray-400">/ 5.0</span>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <p className="text-gray-600">
                    <span className="font-bold text-ocean">+</span> {kite.structured_review.pros[0]}
                  </p>
                  <p className="text-gray-600">
                    <span className="font-bold text-sand">−</span> {kite.structured_review.cons[0]}
                  </p>
                </div>
                <p className="mt-3 border-t border-gray-200 pt-2 text-xs text-gray-500">
                  Evidence: {evidenceLabel}
                  {evidenceSources.length > 0 && ` · ${evidenceSources.join(', ')}`}
                </p>
                <a
                  href="#review-summary"
                  className="mt-2 inline-block text-xs font-semibold text-ocean hover:underline"
                >
                  Full verdict &amp; sources ↓
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Discipline Scores + Interactive Size Guide */}
      <div className="mb-6 grid gap-6 md:grid-cols-2">
        <section className="border border-gray-200 bg-card p-5">
          <h2 className="mb-4 text-sm font-bold text-slate">
            Discipline scores
          </h2>
          <div className="space-y-3">
            {DISCIPLINE_ROWS.map(({ key, label }) => {
              const score = kite.discipline_scores[key];
              return (
                <div key={key}>
                  <div className="mb-1 flex items-baseline justify-between text-xs">
                    <span className="text-gray-600">{label}</span>
                    <span className="font-mono font-semibold tabular-nums text-slate">{score}/100</span>
                  </div>
                  <div className="h-2 w-full bg-gray-100">
                    <div
                      className={`h-full ${score >= 80 ? 'bg-ocean' : 'bg-gray-400'}`}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border border-gray-200 bg-card p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-slate">
              {sizeMode === 'single' ? 'Recommended kite size' : 'Quiver planner'}
            </h2>
            <span className="border border-ocean bg-ocean-light px-2.5 py-0.5 font-mono text-sm font-bold tabular-nums text-ocean">
              {sizeMode === 'single'
                ? sizeRec.minSize === sizeRec.maxSize
                  ? `${sizeRec.minSize}m`
                  : `${sizeRec.minSize}–${sizeRec.maxSize}m`
                : quiverRec.slots.map((s) => `${s.size}m`).join(' + ') || 'N/A'}
            </span>
          </div>

          {kite.sizes.length >= 2 && (
            <div className="mb-3 grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'single', label: 'Single size' },
                  { id: 'quiver-2', label: '2-kite quiver' },
                  { id: 'quiver-3', label: '3-kite quiver' },
                ] as const
              ).map((tab) => {
                const disabled = tab.id === 'quiver-3' && kite.sizes.length < 3;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSizeMode(tab.id)}
                    aria-pressed={sizeMode === tab.id}
                    className={`border py-1 text-[11px] font-semibold transition-colors ${
                      sizeMode === tab.id
                        ? 'border-ocean bg-ocean text-white'
                        : disabled
                          ? 'cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300'
                          : 'border-gray-200 bg-surface text-gray-600 hover:border-gray-400'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          <p className="mb-4 text-xs text-gray-600">
            {sizeMode === 'single' ? sizeRec.note : quiverRec.note}
          </p>

          <div className="space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor="detail-weight" className="text-gray-500">Rider weight</label>
                <span className="font-mono font-semibold tabular-nums text-slate">
                  {riderWeightKg} kg ({Math.round(riderWeightKg * 2.20462)} lb)
                </span>
              </div>
              <input
                id="detail-weight"
                type="range"
                min={50}
                max={120}
                step={1}
                value={riderWeightKg}
                onChange={(e) => setRiderWeightKg(Number(e.target.value))}
                className="w-full"
                style={{ '--range-pct': `${((riderWeightKg - 50) / (120 - 50)) * 100}%` } as CSSProperties}
              />
            </div>

            {sizeMode === 'single' ? (
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label htmlFor="detail-wind" className="text-gray-500">Target wind</label>
                  <span className="font-mono font-semibold tabular-nums text-slate">{windKnots} kt</span>
                </div>
                <input
                  id="detail-wind"
                  type="range"
                  min={10}
                  max={35}
                  step={1}
                  value={windKnots}
                  onChange={(e) => setWindKnots(Number(e.target.value))}
                  className="w-full"
                  style={{ '--range-pct': `${((windKnots - 10) / (35 - 10)) * 100}%` } as CSSProperties}
                />
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <label htmlFor="detail-wind-min" className="text-gray-500">Light days</label>
                    <span className="font-mono font-semibold tabular-nums text-slate">{windMin} kt</span>
                  </div>
                  <input
                    id="detail-wind-min"
                    type="range"
                    min={10}
                    max={24}
                    step={1}
                    value={windMin}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setWindMin(next);
                      if (windMax < next + 4) setWindMax(Math.min(38, next + 4));
                    }}
                    className="w-full"
                    style={{ '--range-pct': `${((windMin - 10) / (24 - 10)) * 100}%` } as CSSProperties}
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <label htmlFor="detail-wind-max" className="text-gray-500">Nuking days</label>
                    <span className="font-mono font-semibold tabular-nums text-slate">{windMax} kt</span>
                  </div>
                  <input
                    id="detail-wind-max"
                    type="range"
                    min={18}
                    max={38}
                    step={1}
                    value={windMax}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setWindMax(next);
                      if (windMin > next - 4) setWindMin(Math.max(10, next - 4));
                    }}
                    className="w-full"
                    style={{ '--range-pct': `${((windMax - 18) / (38 - 18)) * 100}%` } as CSSProperties}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {(['twin-tip', 'surfboard', 'hydrofoil'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBoardType(b)}
                  aria-pressed={boardType === b}
                  className={`border py-1.5 text-xs font-semibold capitalize transition-colors ${
                    boardType === b
                      ? 'border-ocean bg-ocean text-white'
                      : 'border-gray-200 bg-surface text-gray-600 hover:border-gray-400'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>

            {sizeMode !== 'single' && quiverRec.slots.length > 0 && (
              <div className="mt-3 border-t border-gray-200 pt-3">
                <div className="mb-2 flex items-center justify-between text-[11px] text-gray-500">
                  <span className="font-semibold text-slate">Wind coverage &amp; overlap</span>
                  <span className="font-mono tabular-nums">
                    Target: {windMin}–{windMax} kt
                  </span>
                </div>
                <div className="space-y-2">
                  {quiverRec.slots.map((slot, idx) => {
                    const span = QUIVER_AXIS_MAX - QUIVER_AXIS_MIN;
                    const leftPct = Math.max(
                      0,
                      Math.min(100, ((slot.windLow - QUIVER_AXIS_MIN) / span) * 100),
                    );
                    const rightPct = Math.max(
                      leftPct + 4,
                      Math.min(100, ((slot.windHigh - QUIVER_AXIS_MIN) / span) * 100),
                    );
                    const targetLeftPct = Math.max(
                      0,
                      Math.min(100, ((windMin - QUIVER_AXIS_MIN) / span) * 100),
                    );
                    const targetWidthPct = Math.max(
                      0,
                      Math.min(100 - targetLeftPct, ((windMax - windMin) / span) * 100),
                    );
                    const barColor = QUIVER_BAR_COLORS[idx % QUIVER_BAR_COLORS.length];

                    return (
                      <div key={slot.size} className="grid grid-cols-[2.5rem_1fr_4.5rem] items-center gap-2 text-xs">
                        <span className="font-mono font-bold tabular-nums text-slate">
                          {slot.size}m
                        </span>
                        <div className="relative h-4 overflow-hidden bg-gray-100">
                          <div
                            className="absolute inset-y-0 bg-ocean/10"
                            style={{ left: `${targetLeftPct}%`, width: `${targetWidthPct}%` }}
                          />
                          <div
                            className={`absolute inset-y-0.5 ${barColor}`}
                            style={{
                              left: `${leftPct}%`,
                              width: `${Math.max(4, rightPct - leftPct)}%`,
                            }}
                          />
                        </div>
                        <span className="text-right font-mono text-[11px] tabular-nums text-gray-600">
                          {slot.windLow}–{slot.windHigh} kt
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1.5 grid grid-cols-[2.5rem_1fr_4.5rem] gap-2 font-mono text-[10px] text-gray-400">
                  <span />
                  <div className="flex justify-between">
                    <span>8 kt</span>
                    <span>16</span>
                    <span>24</span>
                    <span>32</span>
                    <span>40 kt</span>
                  </div>
                  <span />
                </div>
              </div>
            )}

            <div className="pt-1 text-right">
              <Link
                href={`/quiver?k=${kite.slug}:${sizeRec.minSize}`}
                className="text-[11px] font-semibold text-ocean hover:underline"
              >
                Mix with another model in Quiver Builder →
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* Specs */}
      <div className="mb-6 border border-gray-200 bg-card p-5">
        <h2 className="mb-4 text-sm font-bold text-slate">
          Specifications
        </h2>
        <div className="grid sm:grid-cols-2 gap-x-8">
          {specs.map(([label, value]) => (
            <div key={label} className="flex justify-between border-b border-gray-100 py-2 text-xs">
              <span className="text-gray-500">{label}</span>
              <span className="font-semibold tabular-nums capitalize text-slate">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Review Summary */}
      {kite.structured_review ? (
        <div id="review-summary" className="mb-6 scroll-mt-20 border border-gray-200 bg-card p-5">
          <div className="mb-1 flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-bold text-slate">
              Review summary
            </h2>
            <span
              className={`border px-2 py-0.5 text-[11px] font-semibold ${
                independenceTier === 'independent'
                  ? 'border-emerald-300 text-emerald-700'
                  : independenceTier === 'shop-only'
                  ? 'border-amber-300 text-amber-700'
                  : 'border-ocean/40 bg-ocean-light text-ocean'
              }`}
            >
              {independenceLabel}
            </span>
          </div>
          <p className="mb-5 text-xs text-gray-500">
            Based on {evidenceLabel}. Brand videos never feed ratings.
          </p>
          <StructuredReview review={kite.structured_review} videos={youtubeReviews} />
        </div>
      ) : (
        <div className="mb-6 border border-gray-200 bg-card p-5">
          <h2 className="mb-2 text-sm font-bold text-slate">
            Review summary
          </h2>
          <p className="text-xs text-gray-500">
            No video reviews yet for this model year.
          </p>
        </div>
      )}

      {/* Video Reviews */}
      {youtubeReviews.length > 0 && (
        <div className="mb-6 border border-gray-200 bg-card p-5">
          <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-[0.1em] text-slate">
            Video reviews
          </h2>
          <YouTubeReviews reviews={youtubeReviews} kiteSlug={kite.slug} />
        </div>
      )}

      {/* Owner Reports */}
      {forumReports.length > 0 && (
        <div className="mb-6 border border-gray-200 bg-card p-5">
          <OwnerReports reports={forumReports} kiteSlug={kite.slug} />
        </div>
      )}

      {/* User Reviews */}
      <div className="mb-6 border border-gray-200 bg-card p-5">
        <UserReviews kiteSlug={kite.slug} />
      </div>

      {/* Pricing & Used Deal Finder */}
      <div className="mb-6 border border-gray-200 bg-card p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-slate">
            Where to buy
          </h2>
          <span className="text-[11px] text-gray-400">
            Shop and used links never affect fit scores or rankings.
          </span>
        </div>
        <div className="space-y-6">
          <div>
            <h3 className="mb-2 text-xs font-semibold text-gray-500">New</h3>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {kite.buy_links.new.map((rawLink, i) => {
                const link = normalizeBuyLink(rawLink);
                const meta = buyLinkTypeMeta(link.type);
                return (
                  <a
                    key={i}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      track('retailer_clicked', {
                        slug: kite.slug,
                        retailer: link.retailer,
                        link_type: link.type ?? 'search_fallback',
                      })
                    }
                    className="flex items-center justify-between gap-3 border border-gray-200 bg-surface p-3.5 transition-colors hover:border-ocean"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate">{link.retailer}</span>
                        <span className="border border-gray-300 bg-card px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
                          {meta.badge}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500">{meta.detail}</div>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-ocean whitespace-nowrap">
                      ${link.price.toLocaleString()}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>

          {kite.price_new_aluula && (
            <p className="font-mono text-xs text-gray-500">
              Aluula version from ${kite.price_new_aluula.toLocaleString()}
            </p>
          )}

          {/* Phase 2a + 2b Used Deal Finder */}
          <div className="border-t border-gray-200 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate">
                  Used deal finder
                </h3>
                <p className="text-[11px] text-gray-500">
                  Pre-filtered second-hand searches for {kite.brand} {kite.model}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterUsedBySize((prev) => !prev)}
                  aria-pressed={filterUsedBySize}
                  className={`border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    filterUsedBySize
                      ? 'border-ocean bg-ocean-light text-ocean'
                      : 'border-gray-200 bg-surface text-gray-600 hover:border-gray-400'
                  }`}
                >
                  {filterUsedBySize ? `Filtering by ${sizeRec.minSize}m ✓` : `Include ${sizeRec.minSize}m size`}
                </button>
                <Link
                  href="/deals"
                  className="text-[11px] font-semibold text-ocean hover:underline"
                >
                  All used deals →
                </Link>
              </div>
            </div>

            {usedDeals.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-[11px] font-semibold text-emerald-700">
                  In-stock used listings ({usedDeals.length})
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {usedDeals.slice(0, 6).map((deal) => {
                    const savingsPct =
                      deal.currency === 'USD' && kite.price_new > deal.price
                        ? Math.round(((kite.price_new - deal.price) / kite.price_new) * 100)
                        : null;
                    const currencySymbol = deal.currency === 'GBP' ? '£' : deal.currency === 'EUR' ? '€' : '$';
                    return (
                      <a
                        key={deal.id}
                        href={deal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          track('used_deal_clicked', {
                            slug: kite.slug,
                            shop: deal.shop,
                            price: deal.price,
                          })
                        }
                        className="flex items-center justify-between gap-3 border border-emerald-200 bg-surface p-3 transition-colors hover:border-ocean"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate">{deal.title}</p>
                          <p className="mt-0.5 text-[11px] text-gray-500">
                            {deal.shop} · {deal.region}
                            {deal.size_m ? ` · ${deal.size_m}m` : ''} · {deal.condition}
                          </p>
                        </div>
                        <div className="shrink-0 text-right font-mono tabular-nums">
                          <span className="block text-sm font-bold text-ocean">
                            {currencySymbol}{Math.round(deal.price).toLocaleString()}
                          </span>
                          {savingsPct && savingsPct >= 10 && (
                            <span className="block text-[10px] font-semibold text-emerald-700">
                              ~{savingsPct}% off new
                            </span>
                          )}
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2">
              {usedLinks.map((link) => (
                <a
                  key={link.source}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    track('used_market_clicked', {
                      slug: kite.slug,
                      source: link.source,
                      size_filtered: filterUsedBySize,
                    })
                  }
                  className="flex items-center justify-between gap-3 border border-gray-200 bg-surface p-3 transition-colors hover:border-ocean"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate">{link.source}</span>
                      <span className="border border-gray-200 bg-card px-1.5 py-0.5 text-[10px] text-gray-500">
                        {link.region}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-gray-500">{link.note}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-ocean" aria-hidden>
                    Search →
                  </span>
                </a>
              ))}
            </div>

            {kite.buy_links.used.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                <span>More classifieds:</span>
                {kite.buy_links.used.map((link, i) => (
                  <a
                    key={i}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track('used_market_clicked', { slug: kite.slug, source: link.source })}
                    className="font-semibold text-ocean hover:underline"
                  >
                    {link.source} →
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-gray-200 pt-4">
            <h3 className="mb-2 text-xs font-semibold text-gray-500">
              Search shops (new)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {retailerSearchUrls(kite).map((r) => (
                <a
                  key={r.name}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track('retailer_search_clicked', { slug: kite.slug, retailer: r.name })}
                  className="inline-flex items-center gap-1 border border-gray-200 bg-surface px-2.5 py-1 text-xs font-semibold text-gray-600 transition-colors hover:border-ocean hover:text-ocean"
                >
                  <span>{r.name}</span>
                  {r.region && <span className="text-[10px] text-gray-400">· {r.region}</span>}
                  <span aria-hidden>→</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Head-to-head comparisons */}
      {matchups.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 font-mono text-xs font-bold uppercase tracking-[0.1em] text-slate">
            Head-to-head comparisons
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {matchups.map((m) => {
              const otherSlug = m.kiteA === kite.slug ? m.kiteB : m.kiteA;
              const other = bySlug.get(otherSlug);
              if (!other) return null;
              return (
                <Link
                  key={m.slug}
                  href={`/compare/${m.slug}`}
                  className="border border-gray-200 bg-card p-3.5 transition-colors hover:border-ocean"
                >
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ocean">
                    {m.category}
                  </p>
                  <p className="mt-1 text-xs font-bold text-slate">
                    {kite.brand} {kite.model} vs {other.brand} {other.model}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-gray-500">{m.angle}</p>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Related Kites */}
      <div>
        <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-[0.1em] text-slate">
          Similar kites
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {related.map((k) => (
            <KiteCard
              key={k.id}
              kite={k}
              usedDealSummary={usedDealSummaries[k.slug]}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
