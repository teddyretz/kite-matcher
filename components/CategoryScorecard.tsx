'use client';

import { Chip } from '@heroui/react';
import {
  SCORECARD_CATEGORIES,
  type ResolvedKiteScorecard,
} from '@/lib/scorecard';

function scoreTone(val: number): { bar: string; text: string } {
  if (val >= 9.0) return { bar: 'bg-success', text: 'text-success' };
  if (val >= 7.8) return { bar: 'bg-accent', text: 'text-foreground' };
  if (val >= 6.5) return { bar: 'bg-foreground/45', text: 'text-foreground/85' };
  return { bar: 'bg-sand', text: 'text-muted' };
}

export default function CategoryScorecard({
  scorecard,
  compact = false,
}: {
  scorecard: ResolvedKiteScorecard;
  compact?: boolean;
}) {
  const bigAirCats = SCORECARD_CATEGORIES.filter((c) => c.group === 'big_air');
  const allRoundCats = SCORECARD_CATEGORIES.filter((c) => c.group === 'all_round');

  const chipColor =
    scorecard.source === 'jason-montreal'
      ? 'success'
      : scorecard.source === 'review-inferred'
        ? 'accent'
        : 'default';

  const renderGroup = (title: string, cats: typeof SCORECARD_CATEGORIES) => (
    <div className="space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{title}</p>
      <div className="space-y-2.5">
        {cats.map((cat) => {
          const val = scorecard.scores[cat.key];
          const tone = scoreTone(val);
          return (
            <div key={cat.key} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-semibold text-foreground">{cat.label}</span>
                  {!compact && (
                    <span className="ml-2 hidden text-[11px] text-muted sm:inline">
                      {cat.description}
                    </span>
                  )}
                </div>
                <span className={`shrink-0 font-bold tabular-nums ${tone.text}`}>
                  {val.toFixed(1)}
                  <span className="font-normal text-muted">/10</span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-tertiary">
                <div
                  className={`h-full rounded-full transition-all ${tone.bar}`}
                  style={{ width: `${Math.min(100, Math.max(0, val * 10))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="rounded-2xl border border-border bg-surface-secondary/70 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
            Performance Scorecard
          </h3>
          <Chip size="sm" variant="soft" color={chipColor} className="rounded-full text-[11px] font-semibold">
            {scorecard.sourceLabel}
          </Chip>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-muted">
            Big Air avg{' '}
            <strong className="font-semibold tabular-nums text-foreground">
              {scorecard.bigAirAvg.toFixed(1)}
            </strong>
          </span>
          {scorecard.source === 'jason-montreal' && scorecard.jasonVideoUrl && (
            <a
              href={scorecard.jasonVideoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-accent hover:underline"
            >
              Watch review ↗
            </a>
          )}
        </div>
      </div>

      <div className={`grid gap-5 ${compact ? 'grid-cols-1' : 'lg:grid-cols-2 lg:gap-7'}`}>
        {renderGroup('Big Air & Handling (Jason Montreal scale)', bigAirCats)}
        {renderGroup('Range & Multi-Discipline Use', allRoundCats)}
      </div>

      <p className="mt-4 border-t border-border/70 pt-3 text-[11px] leading-relaxed text-muted">
        {scorecard.sourceDetail} Scores run on a 1-10 scale where 9.0+ is class-benchmark performance,
        7.5-8.9 is strong, and under 6.5 indicates clear trade-offs for that use.
      </p>
    </div>
  );
}
