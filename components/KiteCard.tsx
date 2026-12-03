'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { track } from '@vercel/analytics/react';
import { Card, Chip, Separator, Surface } from '@heroui/react';
import type { Kite } from '@/lib/types';
import { displayFitScore, type KiteSizeRecommendation } from '@/lib/matcher';
import { brandSlug, primaryDisciplineForKite } from '@/lib/seo';
import { sourceIndependenceLabel, sourceIndependenceTier } from '@/lib/reviewers';
import { useCompare } from './CompareContext';

const DISCIPLINE_LABEL: Record<string, string> = {
  freeride: 'Freeride',
  big_air: 'Big Air',
  wave: 'Wave',
  foil: 'Foil',
  freestyle: 'Freestyle',
};

function KiteImage({
  slug,
  model,
  brand,
  compact = false,
  inCompare,
  compareFull,
  onToggleCompare,
}: {
  slug: string;
  model: string;
  brand: string;
  compact?: boolean;
  inCompare: boolean;
  compareFull: boolean;
  onToggleCompare: () => void;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className={`relative w-full ${compact ? 'h-36' : 'h-44'} overflow-hidden bg-surface-secondary`}>
      {imgError ? (
        <div className="flex h-full w-full items-center justify-center">
          <div className="text-center">
            <div className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">
              {brand}
            </div>
            <div className="mt-0.5 text-xs text-muted">{model}</div>
          </div>
        </div>
      ) : (
        <Image
          src={`/kites/${slug}.jpg`}
          alt={`${brand} ${model}`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          onError={() => setImgError(true)}
        />
      )}

      {/* Top-right interactive + Compare / ✓ Added pill */}
      <button
        type="button"
        disabled={!inCompare && compareFull}
        onClick={onToggleCompare}
        aria-label={inCompare ? `Remove ${model} from compare` : `Add ${model} to compare`}
        aria-pressed={inCompare}
        className={`absolute right-2.5 top-2.5 z-10 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-md transition-colors ${
          inCompare
            ? 'border-accent bg-accent text-accent-foreground'
            : compareFull
              ? 'cursor-not-allowed border-border/60 bg-background/70 text-muted opacity-70'
              : 'border-border/80 bg-background/85 text-foreground hover:border-accent hover:text-accent'
        }`}
      >
        {inCompare ? '✓ Added' : '+ Compare'}
      </button>
    </div>
  );
}

export interface KiteCardUsedDealSummary {
  count: number;
  minPrice: number;
  currency: string;
}

interface KiteCardProps {
  kite: Kite;
  matchScore?: number;
  matchLabel?: string;
  matchReasons?: string[];
  tradeoff?: string;
  recommendedSize?: KiteSizeRecommendation;
  compactMatch?: boolean;
  pickLabel?: string;
  usedDealSummary?: KiteCardUsedDealSummary;
}

export default function KiteCard({
  kite,
  matchScore,
  matchReasons,
  tradeoff,
  recommendedSize,
  compactMatch = false,
  pickLabel,
  usedDealSummary,
}: KiteCardProps) {
  const { compareKites, addToCompare, removeFromCompare, isInCompare } = useCompare();
  const inCompare = isInCompare(kite.slug);
  const compareFull = compareKites.length >= 3;
  const primaryDiscipline = DISCIPLINE_LABEL[primaryDisciplineForKite(kite)] ?? 'Freeride';
  const strutLabel = kite.strut_count === 0 ? 'Strutless' : `${kite.strut_count}-Strut`;
  const barLabel =
    kite.bar_type === 'high-y' ? 'High-Y' : kite.bar_type === 'low-v' ? 'Low-V' : 'High-Y / Low-V';
  const constructionLabel = kite.aluula ? 'Aluula' : kite.brainchild ? 'Brainchild' : 'Dacron';
  const sources = kite.structured_review?.sources ?? [];
  const reviewCount = sources.length;
  const independenceTier = sourceIndependenceTier(sources);
  const independenceLabel = sourceIndependenceLabel(sources);
  const usedCurrency =
    usedDealSummary?.currency === 'GBP'
      ? '£'
      : usedDealSummary?.currency === 'EUR'
        ? '€'
        : '$';

  const handleToggleCompare = () => {
    if (inCompare) {
      removeFromCompare(kite.slug);
      const next = compareKites.filter((s) => s !== kite.slug);
      track('compare_updated', {
        kite_slugs: next.join(','),
        count: next.length,
        source: 'index_card',
      });
    } else if (!compareFull) {
      addToCompare(kite.slug);
      const next = [...compareKites, kite.slug];
      track('kite_added_to_compare', {
        slug: kite.slug,
        source: matchScore === undefined ? 'catalog' : 'results',
      });
      track('compare_updated', {
        kite_slugs: next.join(','),
        count: next.length,
        source: 'index_card',
      });
    }
  };

  return (
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-md">
      <KiteImage
        slug={kite.slug}
        model={kite.model}
        brand={kite.brand}
        compact={compactMatch}
        inCompare={inCompare}
        compareFull={compareFull}
        onToggleCompare={handleToggleCompare}
      />

      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* Header: Clickable Brand + Model + Fit Score */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">
              <Link
                href={`/brand/${brandSlug(kite.brand)}`}
                className="transition-colors hover:text-accent hover:underline"
              >
                {kite.brand}
              </Link>{' '}
              · {kite.year}
            </p>
            <h3 className="mt-0.5 truncate text-lg font-bold tracking-tight text-foreground">
              <Link href={`/kite/${kite.slug}`} className="transition-colors hover:text-accent">
                {kite.model}
              </Link>
            </h3>
          </div>
          {matchScore !== undefined && (
            <Chip
              size="sm"
              variant="soft"
              color="accent"
              className="shrink-0 rounded-xl px-2.5 py-1 font-mono font-bold tabular-nums"
            >
              {pickLabel ? `${pickLabel} · ` : ''}
              {displayFitScore(matchScore)}%
            </Chip>
          )}
        </div>

        {/* 3 Hardware Spec Pills: Struts, Bar System, Construction + optional Size / Discipline */}
        <div className="flex flex-wrap gap-1.5">
          <Chip size="sm" variant="soft" className="rounded-full text-[11px] font-semibold">
            {strutLabel}
          </Chip>
          <Chip size="sm" variant="soft" className="rounded-full text-[11px] font-semibold">
            {barLabel}
          </Chip>
          <Chip
            size="sm"
            variant={kite.aluula ? 'soft' : kite.brainchild ? 'secondary' : 'soft'}
            color={kite.aluula ? 'accent' : 'default'}
            className="rounded-full text-[11px] font-semibold"
          >
            {constructionLabel}
          </Chip>
          {recommendedSize && (
            <Chip size="sm" variant="primary" color="accent" className="rounded-full font-mono text-[11px] font-semibold">
              {recommendedSize.minSize === recommendedSize.maxSize
                ? `${recommendedSize.minSize}m`
                : `${recommendedSize.minSize}–${recommendedSize.maxSize}m`}
            </Chip>
          )}
        </div>

        {/* Compact wind & discipline strip */}
        <div className="flex items-center justify-between rounded-xl bg-surface-secondary px-3 py-1.5 text-[11px] tabular-nums">
          <span className="font-semibold text-foreground">{primaryDiscipline}</span>
          <span className="font-mono text-muted">
            {kite.wind_range_low}–{kite.wind_range_high} kt · {kite.canopy_shape}
          </span>
        </div>

        {/* Verdict blurb */}
        {kite.structured_review?.rec_blurb && (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted">
            {kite.structured_review.rec_blurb}
          </p>
        )}

        <Separator />

        {/* Rating + retail price */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          {kite.structured_review ? (
            <span className="flex flex-wrap items-center gap-1.5 text-muted">
              <span className="font-mono">
                <strong className="text-foreground">{kite.structured_review.rating.toFixed(1)}</strong>/5 ·{' '}
                {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
              </span>
              <Chip
                size="sm"
                variant="soft"
                color={
                  independenceTier === 'independent'
                    ? 'success'
                    : independenceTier === 'shop-only'
                      ? 'warning'
                      : 'default'
                }
                className="rounded-full text-[10px] font-semibold"
              >
                {independenceLabel}
              </Chip>
            </span>
          ) : (
            <span className="text-muted">No video reviews yet</span>
          )}
          <span className="font-mono font-bold text-foreground">${kite.price_new.toLocaleString()}</span>
        </div>

        {/* Contextual Deal Available badge */}
        {usedDealSummary && usedDealSummary.count > 0 && (
          <Link
            href={`/deals?kite=${kite.slug}`}
            onClick={() => {
              track('used_deal_clicked', {
                slug: kite.slug,
                source: 'kite_card_badge',
                count: usedDealSummary.count,
              });
              track('retailer_outbound_click', {
                kite_slug: kite.slug,
                brand: kite.brand,
                source_page: matchScore === undefined ? 'index' : 'matcher',
                ...(matchScore !== undefined ? { match_score: displayFitScore(matchScore) } : {}),
              });
            }}
            className="flex items-center justify-between rounded-xl border border-success/30 bg-success/10 px-3 py-1.5 text-[11px] font-semibold text-success transition-colors hover:border-success/60 hover:bg-success/15"
          >
            <span>
              Deal available · {usedDealSummary.count} used from {usedCurrency}
              {Math.round(usedDealSummary.minPrice).toLocaleString()}
            </span>
            <span aria-hidden>→</span>
          </Link>
        )}

        {/* Match reasons / tradeoff */}
        {matchReasons && matchReasons.length > 0 && (
          <Surface variant="secondary" className="rounded-xl p-2.5 text-[11px] leading-4 text-muted">
            <ul className="space-y-1">
              {matchReasons.slice(0, 2).map((reason) => (
                <li key={reason} className="flex gap-1.5">
                  <span className="font-mono font-bold text-accent">+</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
            {tradeoff && (
              <p className="mt-1.5 border-t border-border pt-1.5 text-[11px] text-sand">
                <span className="font-mono font-bold">−</span> {tradeoff}
              </p>
            )}
          </Surface>
        )}

        {/* Conditional Review vs. Spec CTA */}
        <div className="mt-auto pt-1">
          <Link
            href={`/kite/${kite.slug}`}
            onClick={() =>
              track('kite_detail_opened', {
                slug: kite.slug,
                source: matchScore === undefined ? 'catalog' : 'results',
              })
            }
            className="button button--sm button--primary flex w-full items-center justify-center rounded-xl font-semibold"
          >
            {reviewCount > 0
              ? `Read the field notes (${reviewCount}) →`
              : 'View specs & wind range →'}
          </Link>
        </div>
      </div>
    </Card>
  );
}
