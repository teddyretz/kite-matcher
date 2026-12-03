'use client';

import { Chip, Separator, Surface } from '@heroui/react';
import { StructuredReview as StructuredReviewType } from '@/lib/types';
import {
  reviewerByName,
  sourceType,
  splitVideoRatings,
} from '@/lib/reviewers';
import SourceBadge from './SourceBadge';
import CategoryScorecard from './CategoryScorecard';
import type { ResolvedKiteScorecard } from '@/lib/scorecard';

function Stars({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  const hasHalf = rating - full >= 0.3;
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          className={`h-5 w-5 ${
            i <= full
              ? 'text-sand'
              : i === full + 1 && hasHalf
                ? 'text-sand/50'
                : 'text-default'
          }`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

type SourceVideo = {
  reviewer: string;
  video_url: string;
  video_title: string;
  rating?: number;
};

export default function StructuredReview({
  review,
  videos = [],
  scorecard,
}: {
  review: StructuredReviewType;
  videos?: SourceVideo[];
  scorecard?: ResolvedKiteScorecard;
}) {
  const split = splitVideoRatings(videos);
  const showSplit = split.independentAvg !== null || split.shopAvg !== null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-4xl font-bold tabular-nums text-foreground">
            {review.rating.toFixed(1)}
          </span>
          <Stars rating={review.rating} />
          <span className="font-mono text-sm tabular-nums text-muted">/ 5.0</span>
        </div>

        {showSplit && (
          <div className="flex flex-wrap gap-2 text-xs">
            <Chip size="md" variant="soft" color="success" className="rounded-xl px-3">
              <span>Independent</span>{' '}
              <strong className="ml-1 font-mono tabular-nums">
                {split.independentAvg !== null ? `${split.independentAvg.toFixed(1)}/5` : '-'}
              </strong>
              {split.independentCount > 0 && (
                <span className="ml-1 text-[11px] opacity-75">({split.independentCount})</span>
              )}
            </Chip>
            <Chip size="md" variant="soft" color="warning" className="rounded-xl px-3">
              <span>Shop</span>{' '}
              <strong className="ml-1 font-mono tabular-nums">
                {split.shopAvg !== null ? `${split.shopAvg.toFixed(1)}/5` : '-'}
              </strong>
              {split.shopCount > 0 && (
                <span className="ml-1 text-[11px] opacity-75">({split.shopCount})</span>
              )}
            </Chip>
          </div>
        )}
      </div>

      <p className="leading-relaxed text-foreground/85">{review.summary}</p>

      {scorecard && <CategoryScorecard scorecard={scorecard} />}

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-success">Pros</h3>
          <ul className="space-y-2">
            {review.pros.map((p, i) => (
              <li key={i} className="flex gap-2 text-sm text-foreground/85">
                <span className="mt-0.5 font-bold text-success">+</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-sand">Cons</h3>
          <ul className="space-y-2">
            {review.cons.map((c, i) => (
              <li key={i} className="flex gap-2 text-sm text-foreground/85">
                <span className="mt-0.5 font-bold text-sand">−</span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 pt-1 sm:grid-cols-2">
        <Surface className="rounded-2xl border border-success/25 bg-success/10 p-4">
          <p className="mb-1 text-xs font-bold uppercase tracking-wide text-success">Best for</p>
          <p className="text-sm text-foreground/90">{review.best_for}</p>
        </Surface>
        <Surface className="rounded-2xl border border-sand/30 bg-sand-light/40 p-4">
          <p className="mb-1 text-xs font-bold uppercase tracking-wide text-sand">Not for</p>
          <p className="text-sm text-foreground/90">{review.not_for}</p>
        </Surface>
      </div>

      {review.sources.length > 0 && (
        <div>
          <Separator className="mb-4" />
          <h3 className="mb-2.5 text-xs font-semibold text-muted">Reviewer disclosure</h3>
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface-secondary">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="px-3.5 py-2.5 font-semibold">Reviewer</th>
                  <th className="px-3.5 py-2.5 font-semibold">Commercial tie</th>
                  <th className="px-3.5 py-2.5 font-semibold">Score</th>
                  <th className="px-3.5 py-2.5 font-semibold">Disclosure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {review.sources.map((source) => {
                  const video = videos.find((v) => v.reviewer === source);
                  const meta = reviewerByName(source);
                  const type = sourceType(source);
                  return (
                    <tr key={source}>
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-medium text-foreground">
                        {video ? (
                          <a
                            href={video.video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={video.video_title}
                            className="text-accent hover:underline"
                          >
                            {source} ↗
                          </a>
                        ) : (
                          source
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5">
                        <SourceBadge type={type} note={meta?.note} />
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-mono tabular-nums text-foreground">
                        {typeof video?.rating === 'number' ? `${video.rating.toFixed(1)}/5` : '-'}
                      </td>
                      <td className="px-3.5 py-2.5 text-muted">
                        {meta?.note ?? 'Affiliation not yet confirmed.'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
