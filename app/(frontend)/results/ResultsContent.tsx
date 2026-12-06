'use client';

import { useMemo, useState } from 'react';
import { track } from '@vercel/analytics/react';
import { Button, Card, Chip, Separator } from '@heroui/react';
import type { Kite } from '@/lib/types';
import {
  getDiverseAdvisorShortlist,
  getUnifiedMatches,
  type BarPreference,
} from '@/lib/matcher';
import { applyFilters, filtersToRiderProfile, useFilters } from '@/lib/useFilters';
import KiteCard, { type KiteCardUsedDealSummary } from '@/components/KiteCard';
import KiteFilters from '@/components/KiteFilters';
import AdvisorControls, { type AdvisorControlValues } from '@/components/AdvisorControls';

const DISCIPLINE_LABEL: Record<string, string> = {
  freeride: 'Freeride',
  big_air: 'Big Air',
  wave: 'Wave',
  foil: 'Foil',
  freestyle: 'Freestyle',
};

export default function ResultsContent({
  kites,
  usedDealSummaries = {},
}: {
  kites: Kite[];
  usedDealSummaries?: Record<string, KiteCardUsedDealSummary>;
}) {
  const { filters, setFilters, reset } = useFilters();
  const [tunerOpen, setTunerOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied'>('idle');
  const [showAll, setShowAll] = useState(false);

  const profile = useMemo(() => filtersToRiderProfile(filters), [filters]);

  const rankedKites = useMemo(() => {
    const filtered = applyFilters(kites, filters);
    return getUnifiedMatches(filtered, profile);
  }, [kites, filters, profile]);

  const displayKites =
    !showAll && rankedKites.length > 12
      ? getDiverseAdvisorShortlist(rankedKites, 12, 2)
      : rankedKites;

  const handleControlChange = (updates: Partial<AdvisorControlValues>) => {
    setFilters({
      ...(updates.discipline !== undefined ? { discipline: updates.discipline } : {}),
      ...(updates.subFocus !== undefined ? { subFocus: updates.subFocus } : {}),
      ...(updates.boardType !== undefined ? { boardType: updates.boardType } : {}),
      ...(updates.level !== undefined ? { level: updates.level } : {}),
      ...(updates.barType !== undefined ? { barType: updates.barType === 'any' ? '' : updates.barType } : {}),
      ...(updates.construction !== undefined ? { construction: updates.construction } : {}),
      ...(updates.barPressure !== undefined ? { barPressure: updates.barPressure } : {}),
      ...(updates.flyingStyle !== undefined ? { flyingStyle: updates.flyingStyle } : {}),
      ...(updates.windKnots !== undefined ? { windKnots: updates.windKnots } : {}),
      ...(updates.budget !== undefined ? { budget: updates.budget } : {}),
      ...(updates.riderWeightKg !== undefined ? { riderWeightKg: updates.riderWeightKg } : {}),
    });
  };

  const shareResults = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'FindMyKite matches', url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareStatus('copied');
        window.setTimeout(() => setShareStatus('idle'), 1800);
      }
      track('advisor_profile_shared', { level: filters.level });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      await navigator.clipboard.writeText(url);
      setShareStatus('copied');
      window.setTimeout(() => setShareStatus('idle'), 1800);
    }
  };

  const barPref: BarPreference =
    filters.barType === 'high-y' || filters.barType === 'low-v' ? filters.barType : 'any';

  const focusLabel: Record<string, string> = {
    boosting: 'Pure Boosting',
    looping: 'Looping',
    wave_foil: 'Wave / Drift',
    foil_boosting: 'Foil Boosting',
  };

  const summaryChips = [
    DISCIPLINE_LABEL[filters.discipline],
    ...(filters.subFocus !== 'all' && focusLabel[filters.subFocus] ? [focusLabel[filters.subFocus]] : []),
    filters.boardType,
    filters.level,
    `${filters.windKnots} kt`,
    ...(filters.riderWeightKg ? [`${filters.riderWeightKg} kg`] : []),
    ...(barPref !== 'any' ? [barPref.toUpperCase()] : []),
    ...(filters.construction !== 'all' ? [filters.construction] : []),
  ];

  const topThree = displayKites.slice(0, 3);
  const rest = displayKites.slice(3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-border pb-5">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
          Ranked by specs &amp; geometry
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-foreground">
          Your kite matches
        </h1>
        <p className="mt-1 font-mono text-xs text-muted">
          {!showAll && rankedKites.length > 12
            ? `Showing 12 of ${rankedKites.length} matching kites (max 2 per brand)`
            : `${rankedKites.length} matching kites`}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {summaryChips.map((chip) => (
            <Chip key={chip} size="sm" variant="soft" className="rounded-full capitalize">
              {chip}
            </Chip>
          ))}
        </div>
      </div>

      {/* Collapsible live match controls */}
      <Card className="mb-6 p-0 overflow-hidden">
        <button
          type="button"
          onClick={() => setTunerOpen((v) => !v)}
          className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-surface-secondary/50"
          aria-expanded={tunerOpen}
        >
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
              Match controls
            </p>
            <p className="text-sm font-semibold text-foreground">
              Adjust discipline, wind, weight, or bar setup
            </p>
          </div>
          <Chip size="sm" variant="soft" className="rounded-full font-mono text-xs">
            {tunerOpen ? 'Hide ↑' : 'Edit ↓'}
          </Chip>
        </button>

        {tunerOpen && (
          <div className="border-t border-border p-5">
            <AdvisorControls
              compact
              discipline={filters.discipline}
              subFocus={filters.subFocus}
              boardType={filters.boardType}
              level={filters.level}
              barType={barPref}
              construction={filters.construction}
              barPressure={filters.barPressure}
              flyingStyle={filters.flyingStyle}
              windKnots={filters.windKnots}
              budget={filters.budget}
              riderWeightKg={filters.riderWeightKg}
              onChange={handleControlChange}
            />
            <Separator className="my-4" />
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button size="sm" variant="tertiary" onPress={reset} className="rounded-xl">
                Reset
              </Button>
              <Button size="sm" variant="primary" onPress={shareResults} className="rounded-xl">
                {shareStatus === 'copied' ? 'Link copied ✓' : 'Copy share link'}
              </Button>
            </div>
          </div>
        )}
      </Card>

      <div className="flex flex-col gap-5 lg:flex-row lg:gap-8">
        <KiteFilters kites={kites} />
        <div className="min-w-0 flex-1 space-y-8">
          {topThree.length > 0 && (
            <section>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-lg font-bold text-foreground">Top three</h2>
                <span className="font-mono text-[11px] text-muted">Closest spec match</span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {topThree.map((kite, idx) => (
                  <KiteCard
                    key={kite.id}
                    kite={kite}
                    matchScore={kite.score}
                    matchReasons={kite.reasons}
                    tradeoff={kite.tradeoffs[0]}
                    recommendedSize={kite.recommendedSize}
                    compactMatch
                    pickLabel={`#${idx + 1}`}
                    usedDealSummary={usedDealSummaries[kite.slug]}
                  />
                ))}
              </div>
            </section>
          )}

          {rest.length > 0 && (
            <section>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-lg font-bold text-foreground">Also worth comparing</h2>
                <span className="font-mono text-[11px] text-muted">{rest.length} kites</span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((kite) => (
                  <KiteCard
                    key={kite.id}
                    kite={kite}
                    matchScore={kite.score}
                    matchReasons={kite.reasons}
                    tradeoff={kite.tradeoffs[0]}
                    recommendedSize={kite.recommendedSize}
                    compactMatch
                    usedDealSummary={usedDealSummaries[kite.slug]}
                  />
                ))}
              </div>
            </section>
          )}

          {displayKites.length === 0 && (
            <Card className="py-16 text-center text-sm text-muted">
              No kites match these filters. Try widening budget, bar type, or construction.
            </Card>
          )}

          {rankedKites.length > 12 && (
            <div className="text-center">
              <Button
                variant="secondary"
                onPress={() => setShowAll((v) => !v)}
                className="rounded-full px-6 font-semibold"
              >
                {showAll ? 'Show top 12' : `Show all ${rankedKites.length} matches`}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
