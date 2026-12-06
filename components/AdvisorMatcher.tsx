'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { track } from '@vercel/analytics/react';
import { Button, Card, Chip, Separator, Surface } from '@heroui/react';
import type { DisciplineKey, Kite, SkillLevel } from '@/lib/types';
import {
  displayFitScore,
  getDiverseAdvisorShortlist,
  getUnifiedMatches,
  type BarPreference,
  type BarPressurePreference,
  type BoardType,
  type DisciplineSubFocus,
  type FlyingStylePreference,
  type KiteConstruction,
} from '@/lib/matcher';
import { useUrlSearchParams } from '@/lib/useUrlParams';
import AdvisorControls, { type AdvisorControlValues } from '@/components/AdvisorControls';

const INITIAL_VALUES: AdvisorControlValues = {
  discipline: 'freeride',
  subFocus: 'all',
  boardType: 'twin-tip',
  level: 'intermediate',
  barType: 'any',
  construction: 'all',
  barPressure: 'any',
  flyingStyle: 'any',
  windKnots: 18,
  budget: 5000,
  riderWeightKg: null,
};

const VALID_DISCIPLINE = new Set<DisciplineKey>(['freeride', 'big_air', 'wave', 'foil', 'freestyle']);
const VALID_SUB_FOCUS = new Set<DisciplineSubFocus>(['all', 'boosting', 'looping', 'wave_foil', 'foil_boosting']);
const VALID_BOARD = new Set<BoardType>(['twin-tip', 'surfboard', 'hydrofoil']);
const VALID_LEVEL = new Set<SkillLevel>(['beginner', 'intermediate', 'advanced']);
const VALID_BAR = new Set<BarPreference>(['any', 'low-v', 'high-y']);
const VALID_CONSTRUCTION = new Set<KiteConstruction>(['all', 'dacron', 'aluula', 'brainchild']);
const VALID_PRESSURE = new Set<BarPressurePreference>(['any', 'light', 'medium', 'heavy']);
const VALID_FLYING = new Set<FlyingStylePreference>(['any', 'sheet-and-go', 'balanced', 'active']);

function parseMatcherParams(params: URLSearchParams): AdvisorControlValues {
  const discRaw = params.get('discipline')?.replace(/-/g, '_') ?? '';
  const focusRaw = params.get('focus')?.replace(/-/g, '_') ?? '';
  const boardRaw = params.get('board') ?? '';
  const levelRaw = params.get('level') ?? '';
  const barRaw = params.get('bar') ?? params.get('barType') ?? '';
  const constRaw = params.get('construction') ?? '';
  const pressureRaw = params.get('pressure') ?? '';
  const flyingRaw = params.get('flying') ?? '';
  const windNum = Number(params.get('wind'));
  const budgetNum = Number(params.get('budget'));
  const weightNum = Number(params.get('weight'));

  return {
    discipline: VALID_DISCIPLINE.has(discRaw as DisciplineKey)
      ? (discRaw as DisciplineKey)
      : INITIAL_VALUES.discipline,
    subFocus: VALID_SUB_FOCUS.has(focusRaw as DisciplineSubFocus)
      ? (focusRaw as DisciplineSubFocus)
      : INITIAL_VALUES.subFocus,
    boardType: VALID_BOARD.has(boardRaw as BoardType)
      ? (boardRaw as BoardType)
      : INITIAL_VALUES.boardType,
    level: VALID_LEVEL.has(levelRaw as SkillLevel)
      ? (levelRaw as SkillLevel)
      : INITIAL_VALUES.level,
    barType: VALID_BAR.has(barRaw as BarPreference)
      ? (barRaw as BarPreference)
      : INITIAL_VALUES.barType,
    construction: VALID_CONSTRUCTION.has(constRaw as KiteConstruction)
      ? (constRaw as KiteConstruction)
      : INITIAL_VALUES.construction,
    barPressure: VALID_PRESSURE.has(pressureRaw as BarPressurePreference)
      ? (pressureRaw as BarPressurePreference)
      : INITIAL_VALUES.barPressure,
    flyingStyle: VALID_FLYING.has(flyingRaw as FlyingStylePreference)
      ? (flyingRaw as FlyingStylePreference)
      : INITIAL_VALUES.flyingStyle,
    windKnots:
      Number.isFinite(windNum) && windNum >= 10 && windNum <= 35
        ? Math.round(windNum)
        : INITIAL_VALUES.windKnots,
    budget:
      Number.isFinite(budgetNum) && budgetNum >= 800 && budgetNum <= 5000
        ? Math.round(budgetNum)
        : INITIAL_VALUES.budget,
    riderWeightKg:
      params.get('weight') !== null &&
      Number.isFinite(weightNum) &&
      weightNum >= 40 &&
      weightNum <= 140
        ? Math.round(weightNum)
        : null,
  };
}

export default function AdvisorMatcher({
  kites,
  className = '',
  liquidGlass = false,
}: {
  kites: Kite[];
  className?: string;
  liquidGlass?: boolean;
}) {
  const { searchParams, setSearchParams } = useUrlSearchParams();
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const values = useMemo(() => parseMatcherParams(searchParams), [searchParams]);

  const matches = useMemo(
    () =>
      getUnifiedMatches(kites, {
        discipline: values.discipline,
        subFocus: values.subFocus,
        boardType: values.boardType,
        level: values.level,
        barType: values.barType,
        construction: values.construction,
        barPressure: values.barPressure,
        flyingStyle: values.flyingStyle,
        windKnots: values.windKnots,
        budget: values.budget < 5000 ? values.budget : undefined,
        riderWeightKg: values.riderWeightKg ?? undefined,
      }),
    [kites, values],
  );

  const topMatches = useMemo(() => getDiverseAdvisorShortlist(matches, 3, 1), [matches]);

  const handleChange = (updates: Partial<AdvisorControlValues>) => {
    const nextValues: AdvisorControlValues = { ...values, ...updates };
    setSearchParams((next) => {
      if (nextValues.discipline !== INITIAL_VALUES.discipline) next.set('discipline', nextValues.discipline);
      else next.delete('discipline');
      if (nextValues.subFocus !== INITIAL_VALUES.subFocus) next.set('focus', nextValues.subFocus);
      else next.delete('focus');
      if (nextValues.boardType !== INITIAL_VALUES.boardType) next.set('board', nextValues.boardType);
      else next.delete('board');
      if (nextValues.level !== INITIAL_VALUES.level) next.set('level', nextValues.level);
      else next.delete('level');
      if (nextValues.barType !== INITIAL_VALUES.barType) next.set('bar', nextValues.barType);
      else next.delete('bar');
      next.delete('barType');
      if (nextValues.construction !== INITIAL_VALUES.construction) next.set('construction', nextValues.construction);
      else next.delete('construction');
      if (nextValues.barPressure !== INITIAL_VALUES.barPressure) next.set('pressure', nextValues.barPressure);
      else next.delete('pressure');
      if (nextValues.flyingStyle !== INITIAL_VALUES.flyingStyle) next.set('flying', nextValues.flyingStyle);
      else next.delete('flying');
      if (nextValues.windKnots !== INITIAL_VALUES.windKnots) next.set('wind', String(nextValues.windKnots));
      else next.delete('wind');
      if (nextValues.budget < 5000) next.set('budget', String(nextValues.budget));
      else next.delete('budget');
      if (nextValues.riderWeightKg !== null) next.set('weight', String(nextValues.riderWeightKg));
      else next.delete('weight');
    });

    const nextMatches = getUnifiedMatches(kites, {
      discipline: nextValues.discipline,
      subFocus: nextValues.subFocus,
      boardType: nextValues.boardType,
      level: nextValues.level,
      barType: nextValues.barType,
      construction: nextValues.construction,
      barPressure: nextValues.barPressure,
      flyingStyle: nextValues.flyingStyle,
      windKnots: nextValues.windKnots,
      budget: nextValues.budget < 5000 ? nextValues.budget : undefined,
      riderWeightKg: nextValues.riderWeightKg ?? undefined,
    });

    const changedKeys = Object.keys(updates) as Array<keyof AdvisorControlValues>;
    const firstKey = changedKeys[0];
    if (firstKey) {
      const rawVal = updates[firstKey];
      track('matcher_filter_changed', {
        filter_name: firstKey,
        value: rawVal === null ? 'cleared' : String(rawVal),
        eligible_count: nextMatches.length,
      });
    }
    if (nextMatches.length < 3) {
      const active = [
        nextValues.discipline,
        nextValues.barType !== 'any' ? nextValues.barType : null,
        nextValues.construction !== 'all' ? nextValues.construction : null,
        nextValues.budget < 5000 ? `<=$${nextValues.budget}` : null,
      ]
        .filter(Boolean)
        .join(',');
      track('matcher_low_results', {
        eligible_count: nextMatches.length,
        active_filters: active,
      });
    }
  };

  const copySetupLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      track('matcher_share_copied', {
        eligible_count: matches.length,
        discipline: values.discipline,
      });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable.
    }
  };

  const openResults = () => {
    track('advisor_results_opened', {
      level: values.level,
      discipline: values.discipline,
      top_brand: matches[0]?.brand ?? 'none',
      eligible_count: matches.length,
    });
    const params = new URLSearchParams({
      discipline: values.discipline,
      board: values.boardType,
      level: values.level,
      wind: String(values.windKnots),
      sort: 'match',
    });
    if (values.subFocus !== 'all') params.set('focus', values.subFocus);
    if (values.barType !== 'any') params.set('barType', values.barType);
    if (values.construction !== 'all') params.set('construction', values.construction);
    if (values.barPressure !== 'any') params.set('pressure', values.barPressure);
    if (values.flyingStyle !== 'any') params.set('flying', values.flyingStyle);
    if (values.budget < 5000) params.set('budget', String(values.budget));
    if (values.riderWeightKg !== null) params.set('weight', String(values.riderWeightKg));
    router.push(`/results?${params.toString()}`);
  };

  const detailQuery = `?weight=${values.riderWeightKg ?? 80}&wind=${values.windKnots}`;

  const innerContent = (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Chip size="sm" variant="soft" color="accent" className="mb-1.5 rounded-full font-semibold">
            Kite matcher
          </Chip>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            Set up your riding profile
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="tertiary"
            onPress={copySetupLink}
            className="rounded-full text-xs font-semibold"
          >
            {copied ? 'Copied ✓' : 'Copy setup link'}
          </Button>
          <div
            className={
              liquidGlass
                ? 'liquid-glass-tile rounded-xl px-3 py-1.5 text-right'
                : 'rounded-xl bg-surface-secondary px-3 py-1.5 text-right'
            }
          >
            <p className="font-mono text-xl font-bold tabular-nums leading-none text-foreground">
              {matches.length}
            </p>
            <p className="mt-0.5 text-[10px] font-medium text-muted">eligible</p>
          </div>
        </div>
      </div>

      <Separator className={liquidGlass ? 'mb-5 opacity-50' : 'mb-5'} />

      <AdvisorControls {...values} progressiveDisclosure onChange={handleChange} />

      <Separator className={liquidGlass ? 'my-5 opacity-50' : 'my-5'} />

      <div>
        <div className="mb-2.5 flex items-baseline justify-between gap-2">
          <p className="text-xs font-semibold text-foreground">Top 3 preview</p>
          <p className="text-xs text-muted">Click any kite for sizing &amp; specs</p>
        </div>
        {topMatches.length > 0 ? (
          <div className="grid gap-2.5 sm:grid-cols-3">
            {topMatches.map((match) => (
              <Link
                key={match.slug}
                href={`/kite/${match.slug}${detailQuery}`}
                className="group block"
              >
                {liquidGlass ? (
                  <div className="liquid-glass-tile h-full min-w-0 rounded-2xl p-3 transition-colors group-hover:border-accent">
                    <div className="flex items-baseline justify-between gap-1">
                      <p className="font-mono text-sm font-bold tabular-nums text-accent">
                        {displayFitScore(match.score)}%
                      </p>
                      {match.recommendedSize && (
                        <span className="font-mono text-[10px] font-semibold text-foreground">
                          {match.recommendedSize.minSize === match.recommendedSize.maxSize
                            ? `${match.recommendedSize.minSize}m`
                            : `${match.recommendedSize.minSize}-${match.recommendedSize.maxSize}m`}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs font-bold text-foreground group-hover:text-accent">
                      {match.model}
                    </p>
                    <p className="truncate text-[11px] text-muted">{match.brand}</p>
                    <p className="mt-1.5 truncate font-mono text-[10px] text-muted">
                      {match.strut_count === 0 ? '0-st' : `${match.strut_count}-st`} ·{' '}
                      {match.aspect_ratio.replace('-', ' ')} AR · {match.wind_range_low}-{match.wind_range_high}kt
                    </p>
                  </div>
                ) : (
                  <Surface
                    variant="secondary"
                    className="h-full min-w-0 rounded-xl border border-transparent p-3 transition-colors group-hover:border-accent"
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <p className="font-mono text-sm font-bold tabular-nums text-accent">
                        {displayFitScore(match.score)}%
                      </p>
                      {match.recommendedSize && (
                        <span className="font-mono text-[10px] font-semibold text-foreground">
                          {match.recommendedSize.minSize === match.recommendedSize.maxSize
                            ? `${match.recommendedSize.minSize}m`
                            : `${match.recommendedSize.minSize}-${match.recommendedSize.maxSize}m`}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs font-bold text-foreground group-hover:text-accent">
                      {match.model}
                    </p>
                    <p className="truncate text-[11px] text-muted">{match.brand}</p>
                    <p className="mt-1.5 truncate font-mono text-[10px] text-muted">
                      {match.strut_count === 0 ? '0-st' : `${match.strut_count}-st`} ·{' '}
                      {match.aspect_ratio.replace('-', ' ')} AR · {match.wind_range_low}-{match.wind_range_high}kt
                    </p>
                  </Surface>
                )}
              </Link>
            ))}
          </div>
        ) : liquidGlass ? (
          <div className="liquid-glass-tile rounded-2xl p-3.5 text-xs text-muted">
            No kites match all constraints. Try widening budget, bar system, or construction.
          </div>
        ) : (
          <Surface variant="secondary" className="rounded-xl p-3.5 text-xs text-muted">
            No kites match all constraints. Try widening budget, bar system, or construction.
          </Surface>
        )}
      </div>

      <Button
        variant="primary"
        size="lg"
        fullWidth
        onPress={openResults}
        className={liquidGlass ? 'mt-5 rounded-2xl font-semibold shadow-lg' : 'mt-5 rounded-xl font-semibold'}
      >
        View {matches.length} ranked matches →
      </Button>
    </>
  );

  if (liquidGlass) {
    return (
      <div
        role="region"
        aria-label="Interactive Kite Matcher"
        className={`liquid-glass rounded-3xl p-5 sm:p-7 ${className}`.trim()}
      >
        {innerContent}
      </div>
    );
  }

  return <Card className={`p-5 sm:p-6 ${className}`.trim()}>{innerContent}</Card>;
}
