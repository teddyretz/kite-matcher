'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { track } from '@vercel/analytics/react';
import { Button, Card, Chip, Label, Separator, Slider, Surface, Tabs } from '@heroui/react';
import type { DisciplineKey, Kite, ReviewEntry } from '@/lib/types';
import { getRelatedKites, recommendKiteSizeRange, recommendQuiver, type BoardType } from '@/lib/matcher';
import { retailerSearchUrls } from '@/lib/retailers';
import { usedMarketplaceLinks, type UsedDeal } from '@/lib/usedDeals';
import { brandSlug } from '@/lib/seo';
import { getMatchupsForKite } from '@/lib/matchups';
import StructuredReview from '@/components/StructuredReview';
import CategoryScorecard from '@/components/CategoryScorecard';
import { getKiteScorecard } from '@/lib/scorecard';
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
const QUIVER_BAR_COLORS = ['bg-accent', 'bg-foreground/75', 'bg-sand'] as const;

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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const w = Number(params.get('weight'));
    if (Number.isFinite(w) && w >= 50 && w <= 120) {
      setRiderWeightKg(Math.round(w));
    }
    const wind = Number(params.get('wind'));
    if (Number.isFinite(wind) && wind >= 10 && wind <= 35) {
      setWindKnots(Math.round(wind));
    }
  }, []);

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
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav className="mb-5 font-mono text-xs text-muted">
        <Link href="/kites" className="hover:text-accent">Index</Link>
        <span className="mx-2">/</span>
        <Link href={`/brand/${brandSlug(kite.brand)}`} className="hover:text-accent">{kite.brand}</Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">{kite.model} {kite.year}</span>
      </nav>

      {/* Hero */}
      <Card className="mb-6 overflow-hidden p-0">
        <div className="grid md:grid-cols-2">
          <div className="relative h-56 overflow-hidden border-b border-border bg-surface-secondary sm:h-64 md:h-auto md:min-h-[320px] md:border-b-0 md:border-r">
            {imgError ? (
              <div className="absolute inset-0 flex items-center justify-center font-mono text-sm text-muted">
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
            <p className="text-xs font-semibold text-accent">
              {kite.brand} · {kite.year}
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {kite.model}
            </h1>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {kite.teds_pick && (
                <Chip size="sm" variant="soft" color="warning" className="rounded-full font-semibold">
                  Ted&apos;s Pick
                </Chip>
              )}
              <Chip size="sm" variant="secondary" className="rounded-full font-semibold uppercase">
                {kite.canopy_shape}
              </Chip>
              {kite.aluula && (
                <Chip size="sm" variant="soft" color="accent" className="rounded-full font-semibold">
                  Aluula
                </Chip>
              )}
              {kite.brainchild && (
                <Chip size="sm" variant="secondary" className="rounded-full font-semibold">
                  Brainchild
                </Chip>
              )}
              {kite.style_tags.map((tag) => (
                <Chip key={tag} size="sm" variant="soft" className="rounded-full">
                  {tag}
                </Chip>
              ))}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted">{kite.summary}</p>
            <p className="mt-3 text-xs text-muted">
              <strong className="text-foreground">Best for:</strong> {kite.best_for}
            </p>

            {kite.structured_review && (
              <Surface variant="secondary" className="mt-5 rounded-2xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-accent">Review verdict</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {kite.structured_review.rec_blurb}
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono">
                    <span className="text-2xl font-bold tabular-nums text-foreground">
                      {kite.structured_review.rating.toFixed(1)}
                    </span>
                    <span className="block text-[10px] text-muted">/ 5.0</span>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <p className="text-muted">
                    <span className="font-bold text-accent">+</span> {kite.structured_review.pros[0]}
                  </p>
                  <p className="text-muted">
                    <span className="font-bold text-sand">−</span> {kite.structured_review.cons[0]}
                  </p>
                </div>
                <Separator className="my-3" />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-muted">
                    Evidence: {evidenceLabel}
                    {evidenceSources.length > 0 && ` · ${evidenceSources.join(', ')}`}
                  </span>
                  <a
                    href="#review-summary"
                    className="font-semibold text-accent hover:underline"
                  >
                    Full verdict &amp; sources ↓
                  </a>
                </div>
              </Surface>
            )}
          </div>
        </div>
      </Card>

      {/* Discipline Scores + Interactive Size Guide & Quiver Planner */}
      <div className="mb-6 grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-bold text-foreground">Discipline scores</h2>
          <div className="space-y-3.5">
            {DISCIPLINE_ROWS.map(({ key, label }) => {
              const score = kite.discipline_scores[key];
              return (
                <div key={key}>
                  <div className="mb-1.5 flex items-baseline justify-between text-xs">
                    <span className="text-muted">{label}</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                      {score}/100
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-secondary">
                    <div
                      className={`h-full rounded-full ${score >= 80 ? 'bg-accent' : 'bg-muted/50'}`}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-foreground">
              {sizeMode === 'single' ? 'Recommended kite size' : 'Quiver planner'}
            </h2>
            <Chip
              size="md"
              variant="soft"
              color="accent"
              className="rounded-xl font-mono font-bold tabular-nums"
            >
              {sizeMode === 'single'
                ? sizeRec.minSize === sizeRec.maxSize
                  ? `${sizeRec.minSize}m`
                  : `${sizeRec.minSize}–${sizeRec.maxSize}m`
                : quiverRec.slots.map((s) => `${s.size}m`).join(' + ') || 'N/A'}
            </Chip>
          </div>

          {kite.sizes.length >= 2 && (
            <Tabs
              selectedKey={sizeMode}
              onSelectionChange={(k) => setSizeMode(k as SizePlannerMode)}
              className="mb-3 w-full"
            >
              <Tabs.ListContainer>
                <Tabs.List aria-label="Sizing planner mode" className="w-full">
                  <Tabs.Tab id="single" className="flex-1 text-xs">
                    Single size
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="quiver-2" className="flex-1 text-xs">
                    2-kite quiver
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="quiver-3" isDisabled={kite.sizes.length < 3} className="flex-1 text-xs">
                    3-kite quiver
                    <Tabs.Indicator />
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs.ListContainer>
            </Tabs>
          )}

          <p className="mb-4 text-xs text-muted">
            {sizeMode === 'single' ? sizeRec.note : quiverRec.note}
          </p>

          <div className="space-y-4">
            <Slider
              minValue={50}
              maxValue={120}
              step={1}
              value={riderWeightKg}
              onChange={(v) => setRiderWeightKg(Array.isArray(v) ? v[0] : v)}
              className="w-full"
            >
              <Label className="text-xs text-muted">Rider weight</Label>
              <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-foreground">
                {() => `${riderWeightKg} kg (${Math.round(riderWeightKg * 2.20462)} lb)`}
              </Slider.Output>
              <Slider.Track>
                <Slider.Fill />
                <Slider.Thumb />
              </Slider.Track>
            </Slider>

            {sizeMode === 'single' ? (
              <Slider
                minValue={10}
                maxValue={35}
                step={1}
                value={windKnots}
                onChange={(v) => setWindKnots(Array.isArray(v) ? v[0] : v)}
                className="w-full"
              >
                <Label className="text-xs text-muted">Target wind</Label>
                <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-foreground">
                  {() => `${windKnots} kt`}
                </Slider.Output>
                <Slider.Track>
                  <Slider.Fill />
                  <Slider.Thumb />
                </Slider.Track>
              </Slider>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <Slider
                  minValue={10}
                  maxValue={24}
                  step={1}
                  value={windMin}
                  onChange={(v) => {
                    const next = Array.isArray(v) ? v[0] : v;
                    setWindMin(next);
                    if (windMax < next + 4) setWindMax(Math.min(38, next + 4));
                  }}
                  className="w-full"
                >
                  <Label className="text-xs text-muted">Light days</Label>
                  <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-foreground">
                    {() => `${windMin} kt`}
                  </Slider.Output>
                  <Slider.Track>
                    <Slider.Fill />
                    <Slider.Thumb />
                  </Slider.Track>
                </Slider>

                <Slider
                  minValue={18}
                  maxValue={38}
                  step={1}
                  value={windMax}
                  onChange={(v) => {
                    const next = Array.isArray(v) ? v[0] : v;
                    setWindMax(next);
                    if (windMin > next - 4) setWindMin(Math.max(10, next - 4));
                  }}
                  className="w-full"
                >
                  <Label className="text-xs text-muted">Nuking days</Label>
                  <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-foreground">
                    {() => `${windMax} kt`}
                  </Slider.Output>
                  <Slider.Track>
                    <Slider.Fill />
                    <Slider.Thumb />
                  </Slider.Track>
                </Slider>
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {(['twin-tip', 'surfboard', 'hydrofoil'] as const).map((b) => (
                <Button
                  key={b}
                  size="sm"
                  variant={boardType === b ? 'primary' : 'tertiary'}
                  onPress={() => setBoardType(b)}
                  aria-pressed={boardType === b}
                  className="rounded-xl text-xs font-semibold capitalize"
                >
                  {b}
                </Button>
              ))}
            </div>

            {sizeMode !== 'single' && quiverRec.slots.length > 0 && (
              <div className="mt-3 border-t border-border pt-3">
                <div className="mb-2 flex items-center justify-between text-[11px] text-muted">
                  <span className="font-semibold text-foreground">Wind coverage &amp; overlap</span>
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
                        <span className="font-mono font-bold tabular-nums text-foreground">
                          {slot.size}m
                        </span>
                        <div className="relative h-3.5 overflow-hidden rounded-full bg-surface-secondary">
                          <div
                            className="absolute inset-y-0 bg-accent/15"
                            style={{ left: `${targetLeftPct}%`, width: `${targetWidthPct}%` }}
                          />
                          <div
                            className={`absolute inset-y-0 rounded-full ${barColor}`}
                            style={{
                              left: `${leftPct}%`,
                              width: `${Math.max(4, rightPct - leftPct)}%`,
                            }}
                          />
                        </div>
                        <span className="text-right font-mono text-[11px] tabular-nums text-muted">
                          {slot.windLow}–{slot.windHigh} kt
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1.5 grid grid-cols-[2.5rem_1fr_4.5rem] gap-2 font-mono text-[10px] text-muted">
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
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                Mix with another model in Quiver Builder →
              </Link>
            </div>
          </div>
        </Card>
      </div>

      {/* Specs */}
      <Card className="mb-6 p-5">
        <h2 className="mb-4 text-sm font-bold text-foreground">Specifications</h2>
        <div className="grid gap-x-8 sm:grid-cols-2">
          {specs.map(([label, value]) => (
            <div key={label} className="flex justify-between border-b border-border/60 py-2.5 text-xs">
              <span className="text-muted">{label}</span>
              <span className="font-semibold capitalize tabular-nums text-foreground">{value}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Review Summary & Multi-Category Scorecard */}
      {(() => {
        const scorecard = getKiteScorecard(kite);
        return kite.structured_review ? (
          <Card id="review-summary" className="mb-6 scroll-mt-20 p-5">
            <div className="mb-1 flex flex-wrap items-center gap-2.5">
              <h2 className="text-sm font-bold text-foreground">Review summary</h2>
              <Chip
                size="sm"
                variant="soft"
                color={
                  independenceTier === 'independent'
                    ? 'success'
                    : independenceTier === 'shop-only'
                      ? 'warning'
                      : 'accent'
                }
                className="rounded-full text-[11px] font-semibold"
              >
                {independenceLabel}
              </Chip>
            </div>
            <p className="mb-5 text-xs text-muted">
              Based on {evidenceLabel}. Brand videos never feed ratings.
            </p>
            <StructuredReview
              review={kite.structured_review}
              videos={youtubeReviews}
              scorecard={scorecard}
            />
          </Card>
        ) : (
          <Card className="mb-6 space-y-4 p-5">
            <div>
              <h2 className="mb-1 text-sm font-bold text-foreground">Performance scorecard</h2>
              <p className="text-xs text-muted">
                No video reviews yet for this model year. Category scores below are estimated from kite geometry and physical specs.
              </p>
            </div>
            <CategoryScorecard scorecard={scorecard} />
          </Card>
        );
      })()}

      {/* Video Reviews */}
      {youtubeReviews.length > 0 && (
        <Card className="mb-6 p-5">
          <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-[0.1em] text-foreground">
            Video reviews
          </h2>
          <YouTubeReviews reviews={youtubeReviews} kiteSlug={kite.slug} />
        </Card>
      )}

      {/* Owner Reports */}
      {forumReports.length > 0 && (
        <Card className="mb-6 p-5">
          <OwnerReports reports={forumReports} kiteSlug={kite.slug} />
        </Card>
      )}

      {/* User Reviews */}
      <Card className="mb-6 p-5">
        <UserReviews kiteSlug={kite.slug} />
      </Card>

      {/* Pricing & Used Deal Finder */}
      <Card id="used-deals" className="mb-6 scroll-mt-20 p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-foreground">Where to buy</h2>
          <span className="text-[11px] text-muted">
            Shop and used links never affect fit scores or rankings.
          </span>
        </div>
        <div className="space-y-6">
          <div>
            <h3 className="mb-2.5 text-xs font-semibold text-muted">New</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-secondary p-3.5 transition-colors hover:border-accent"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-foreground">{link.retailer}</span>
                        <Chip size="sm" variant="soft" className="rounded-full text-[10px]">
                          {meta.badge}
                        </Chip>
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted">{meta.detail}</div>
                    </div>
                    <span className="whitespace-nowrap font-mono text-sm font-bold tabular-nums text-accent">
                      ${link.price.toLocaleString()}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>

          {kite.price_new_aluula && (
            <p className="font-mono text-xs text-muted">
              Aluula version from ${kite.price_new_aluula.toLocaleString()}
            </p>
          )}

          <Separator />

          {/* Used Deal Finder */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-foreground">Used deal finder</h3>
                <p className="text-[11px] text-muted">
                  Pre-filtered second-hand searches for {kite.brand} {kite.model}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={filterUsedBySize ? 'primary' : 'tertiary'}
                  onPress={() => setFilterUsedBySize((prev) => !prev)}
                  aria-pressed={filterUsedBySize}
                  className="rounded-full px-3 text-[11px] font-semibold"
                >
                  {filterUsedBySize ? `Filtering by ${sizeRec.minSize}m ✓` : `Include ${sizeRec.minSize}m size`}
                </Button>
                <Link
                  href="/deals"
                  className="text-[11px] font-semibold text-accent hover:underline"
                >
                  All used deals →
                </Link>
              </div>
            </div>

            {usedDeals.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-[11px] font-semibold text-success">
                  In-stock used listings ({usedDeals.length})
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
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
                        className="flex items-center justify-between gap-3 rounded-2xl border border-success/40 bg-surface-secondary p-3.5 transition-colors hover:border-accent"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">{deal.title}</p>
                          <p className="mt-0.5 text-[11px] text-muted">
                            {deal.shop} · {deal.region}
                            {deal.size_m ? ` · ${deal.size_m}m` : ''} · {deal.condition}
                          </p>
                        </div>
                        <div className="shrink-0 text-right font-mono tabular-nums">
                          <span className="block text-sm font-bold text-accent">
                            {currencySymbol}{Math.round(deal.price).toLocaleString()}
                          </span>
                          {savingsPct && savingsPct >= 10 && (
                            <span className="block text-[10px] font-semibold text-success">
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

            <div className="grid gap-3 sm:grid-cols-2">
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
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-secondary p-3.5 transition-colors hover:border-accent"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-foreground">{link.source}</span>
                      <Chip size="sm" variant="soft" className="rounded-full text-[10px]">
                        {link.region}
                      </Chip>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">{link.note}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-accent" aria-hidden>
                    Search →
                  </span>
                </a>
              ))}
            </div>

            {kite.buy_links.used.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                <span>More classifieds:</span>
                {kite.buy_links.used.map((link, i) => (
                  <a
                    key={i}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track('used_market_clicked', { slug: kite.slug, source: link.source })}
                    className="font-semibold text-accent hover:underline"
                  >
                    {link.source} →
                  </a>
                ))}
              </div>
            )}
          </div>

          <Separator />

          <div>
            <h3 className="mb-2.5 text-xs font-semibold text-muted">Search shops (new)</h3>
            <div className="flex flex-wrap gap-2">
              {retailerSearchUrls(kite).map((r) => (
                <a
                  key={r.name}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track('retailer_search_clicked', { slug: kite.slug, retailer: r.name })}
                  className="button button--sm button--tertiary rounded-full text-xs font-semibold"
                >
                  <span>{r.name}</span>
                  {r.region && <span className="text-[10px] opacity-70">· {r.region}</span>}
                  <span aria-hidden>→</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Head-to-head comparisons */}
      {matchups.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 font-mono text-xs font-bold uppercase tracking-[0.1em] text-foreground">
            Head-to-head comparisons
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {matchups.map((m) => {
              const otherSlug = m.kiteA === kite.slug ? m.kiteB : m.kiteA;
              const other = bySlug.get(otherSlug);
              if (!other) return null;
              return (
                <Link key={m.slug} href={`/compare/${m.slug}`} className="block">
                  <Card className="h-full p-4 transition-all hover:border-accent hover:shadow-sm">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                      {m.category}
                    </p>
                    <p className="mt-1 text-xs font-bold text-foreground">
                      {kite.brand} {kite.model} vs {other.brand} {other.model}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] text-muted">{m.angle}</p>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Related Kites */}
      <div>
        <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-[0.1em] text-foreground">
          Similar kites
        </h2>
        <div className="grid gap-5 sm:grid-cols-3">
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
