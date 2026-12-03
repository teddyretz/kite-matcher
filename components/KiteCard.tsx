'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { track } from '@vercel/analytics/react';
import { Button, Card, Chip, Separator, Surface } from '@heroui/react';
import type { Kite } from '@/lib/types';
import { displayFitScore, type KiteSizeRecommendation } from '@/lib/matcher';
import { primaryDisciplineForKite } from '@/lib/seo';
import { sourceIndependenceLabel, sourceIndependenceTier } from '@/lib/reviewers';
import { useCompare } from './CompareContext';

const DISCIPLINE_LABEL: Record<string, string> = {
  freeride: 'Freeride',
  big_air: 'Big Air',
  wave: 'Wave',
  foil: 'Foil',
  freestyle: 'Freestyle',
};

function KiteImage({ slug, model, brand, compact = false }: { slug: string; model: string; brand: string; compact?: boolean }) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div className={`w-full ${compact ? 'h-36' : 'h-44'} flex items-center justify-center bg-surface-secondary`}>
        <div className="text-center">
          <div className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">{brand}</div>
          <div className="mt-0.5 text-xs text-muted">{model}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${compact ? 'h-36' : 'h-44'} overflow-hidden bg-surface-secondary`}>
      <Image
        src={`/kites/${slug}.jpg`}
        alt={`${brand} ${model}`}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        onError={() => setImgError(true)}
      />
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
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const inCompare = isInCompare(kite.slug);
  const primaryDiscipline = DISCIPLINE_LABEL[primaryDisciplineForKite(kite)] ?? 'Freeride';
  const barLabel = kite.bar_type === 'high-y' ? 'High-Y' : kite.bar_type === 'low-v' ? 'Low-V' : 'High-Y / Low-V';
  const sources = kite.structured_review?.sources ?? [];
  const independenceTier = sourceIndependenceTier(sources);
  const independenceLabel = sourceIndependenceLabel(sources);
  const usedCurrency =
    usedDealSummary?.currency === 'GBP'
      ? '£'
      : usedDealSummary?.currency === 'EUR'
        ? '€'
        : '$';

  return (
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-md">
      <KiteImage slug={kite.slug} model={kite.model} brand={kite.brand} compact={compactMatch} />

      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* Header: Brand/year + fit score */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">
              {kite.brand} · {kite.year}
            </p>
            <h3 className="mt-0.5 truncate text-lg font-bold tracking-tight text-foreground">
              {kite.model}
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

        {/* Dense tabular spec strip */}
        <Surface variant="secondary" className="grid grid-cols-3 divide-x divide-border/70 rounded-xl text-[11px] tabular-nums">
          <div className="px-2.5 py-1.5">
            <span className="block text-[10px] text-muted">Wind</span>
            <span className="font-mono font-semibold text-foreground">
              {kite.wind_range_low}–{kite.wind_range_high}kt
            </span>
          </div>
          <div className="px-2.5 py-1.5">
            <span className="block text-[10px] text-muted">Frame</span>
            <span className="font-semibold text-foreground">
              {kite.strut_count === 0 ? '0-st' : `${kite.strut_count}-st`} · {kite.canopy_shape}
            </span>
          </div>
          <div className="px-2.5 py-1.5">
            <span className="block text-[10px] text-muted">Bar</span>
            <span className="font-semibold text-foreground">{barLabel}</span>
          </div>
        </Surface>

        {/* Compact HeroUI chips */}
        <div className="flex flex-wrap gap-1.5">
          <Chip size="sm" variant="soft" className="rounded-full text-[11px]">
            {primaryDiscipline}
          </Chip>
          {kite.aluula && (
            <Chip size="sm" variant="soft" color="accent" className="rounded-full text-[11px] font-semibold">
              Aluula
            </Chip>
          )}
          {kite.brainchild && (
            <Chip size="sm" variant="secondary" className="rounded-full text-[11px] font-semibold">
              Brainchild
            </Chip>
          )}
          {recommendedSize && (
            <Chip size="sm" variant="primary" color="accent" className="rounded-full text-[11px] font-semibold">
              Size{' '}
              {recommendedSize.minSize === recommendedSize.maxSize
                ? `${recommendedSize.minSize}m`
                : `${recommendedSize.minSize}–${recommendedSize.maxSize}m`}
            </Chip>
          )}
        </div>

        {/* Verdict blurb */}
        {kite.structured_review?.rec_blurb && (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted">
            {kite.structured_review.rec_blurb}
          </p>
        )}

        <Separator />

        {/* Rating + price */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          {kite.structured_review ? (
            <span className="flex flex-wrap items-center gap-1.5 text-muted">
              <span className="font-mono">
                <strong className="text-foreground">{kite.structured_review.rating.toFixed(1)}</strong>/5 ·{' '}
                {kite.structured_review.sources.length}{' '}
                {kite.structured_review.sources.length === 1 ? 'review' : 'reviews'}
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
                className="rounded-full text-[10px]"
              >
                {independenceLabel}
              </Chip>
            </span>
          ) : (
            <span className="text-muted">No reviews yet</span>
          )}
          <span className="font-mono text-sm font-bold text-foreground">
            ${kite.price_new.toLocaleString()}
          </span>
        </div>

        {usedDealSummary && usedDealSummary.count > 0 && (
          <Link
            href={`/deals?q=${encodeURIComponent(`${kite.brand} ${kite.model}`)}`}
            onClick={() =>
              track('used_deal_clicked', {
                slug: kite.slug,
                source: 'kite_card_badge',
                count: usedDealSummary.count,
              })
            }
            className="flex items-center justify-between rounded-xl bg-success/12 px-3 py-1.5 text-[11px] font-semibold text-success transition-colors hover:bg-success/20"
          >
            <span>
              {usedDealSummary.count} used in stock from {usedCurrency}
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
              <p className="mt-1.5 border-t border-border/70 pt-1.5 text-[11px] text-sand">
                <span className="font-mono font-bold">−</span> {tradeoff}
              </p>
            )}
          </Surface>
        )}

        {/* Actions */}
        <div className="mt-auto flex items-center gap-2 pt-1">
          <Link
            href={`/kite/${kite.slug}`}
            onClick={() =>
              track('kite_detail_opened', {
                slug: kite.slug,
                source: matchScore === undefined ? 'catalog' : 'results',
              })
            }
            className="button button--sm button--primary flex-1 rounded-xl text-center font-semibold"
          >
            Specs &amp; reviews
          </Link>
          <Button
            isIconOnly
            size="sm"
            variant={inCompare ? 'primary' : 'tertiary'}
            onPress={() => {
              if (inCompare) removeFromCompare(kite.slug);
              else {
                addToCompare(kite.slug);
                track('kite_added_to_compare', {
                  slug: kite.slug,
                  source: matchScore === undefined ? 'catalog' : 'results',
                });
              }
            }}
            aria-label={inCompare ? `Remove ${kite.model} from compare` : `Add ${kite.model} to compare`}
            aria-pressed={inCompare}
            className="rounded-xl font-mono font-bold"
          >
            {inCompare ? '✓' : '+'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
