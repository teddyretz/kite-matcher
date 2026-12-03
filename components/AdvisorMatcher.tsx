'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { track } from '@vercel/analytics/react';
import { Alert, Button, Card, Chip, Separator, Surface } from '@heroui/react';
import type { Kite } from '@/lib/types';
import {
  displayFitScore,
  getDiverseAdvisorShortlist,
  getUnifiedMatches,
} from '@/lib/matcher';
import AdvisorControls, { type AdvisorControlValues } from '@/components/AdvisorControls';

const INITIAL_VALUES: AdvisorControlValues = {
  discipline: 'freeride',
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

export default function AdvisorMatcher({ kites }: { kites: Kite[] }) {
  const [values, setValues] = useState<AdvisorControlValues>(INITIAL_VALUES);
  const router = useRouter();

  const matches = useMemo(
    () =>
      getUnifiedMatches(kites, {
        discipline: values.discipline,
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
    setValues((prev) => ({ ...prev, ...updates }));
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
    if (values.barType !== 'any') params.set('barType', values.barType);
    if (values.construction !== 'all') params.set('construction', values.construction);
    if (values.barPressure !== 'any') params.set('pressure', values.barPressure);
    if (values.flyingStyle !== 'any') params.set('flying', values.flyingStyle);
    if (values.budget < 5000) params.set('budget', String(values.budget));
    if (values.riderWeightKg !== null) params.set('weight', String(values.riderWeightKg));
    router.push(`/results?${params.toString()}`);
  };

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-accent">Kite matcher</p>
          <h2 className="mt-0.5 text-xl font-bold tracking-tight text-foreground">
            Set up your riding profile
          </h2>
        </div>
        <Chip size="md" variant="soft" color="accent" className="rounded-2xl px-3 py-1 font-mono font-bold tabular-nums">
          {matches.length} eligible
        </Chip>
      </div>

      <Separator className="my-5" />

      <AdvisorControls {...values} onChange={handleChange} />

      <Separator className="my-5" />

      <div>
        <div className="mb-2.5 flex items-baseline justify-between gap-2">
          <p className="text-xs font-semibold text-muted">Top 3 preview</p>
          <p className="text-xs text-muted">Ranked on specs only</p>
        </div>
        {topMatches.length > 0 ? (
          <div className="grid grid-cols-3 gap-2.5">
            {topMatches.map((match) => (
              <Surface
                key={match.slug}
                variant="secondary"
                className="min-w-0 rounded-2xl p-3"
              >
                <p className="font-mono text-sm font-bold tabular-nums text-accent">
                  {displayFitScore(match.score)}%
                </p>
                <p className="mt-0.5 truncate text-xs font-semibold text-foreground">
                  {match.model}
                </p>
                <p className="truncate text-[11px] text-muted">
                  {match.brand}
                  {match.recommendedSize
                    ? ` · ${match.recommendedSize.minSize}–${match.recommendedSize.maxSize}m`
                    : ''}
                </p>
              </Surface>
            ))}
          </div>
        ) : (
          <Alert status="warning">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>
                No kites match all constraints. Try widening budget, bar system, or construction.
              </Alert.Description>
            </Alert.Content>
          </Alert>
        )}
      </div>

      <Button
        variant="primary"
        size="lg"
        fullWidth
        onPress={openResults}
        className="mt-5 rounded-2xl font-semibold"
      >
        View {matches.length} ranked matches →
      </Button>
    </Card>
  );
}
