'use client';

import { track } from '@vercel/analytics';
import { Chip, Surface } from '@heroui/react';
import { ReviewEntry } from '@/lib/types';
import { reviewerForChannel } from '@/lib/reviewers';
import SourceBadge from './SourceBadge';

type YouTubeReview = Extract<ReviewEntry, { source: 'youtube' }>;

export default function YouTubeReviews({ reviews, kiteSlug }: { reviews: YouTubeReview[]; kiteSlug: string }) {
  if (reviews.length === 0) return null;

  return (
    <div className="space-y-5">
      {reviews.map((r, i) => (
        <Surface
          key={i}
          variant="secondary"
          className="overflow-hidden rounded-2xl border border-border"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div>
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                {r.reviewer}
                <SourceBadge
                  type={reviewerForChannel(r.channel_url)?.type ?? 'unverified'}
                  note={reviewerForChannel(r.channel_url)?.note}
                />
                {typeof r.rating === 'number' && (
                  <Chip size="sm" variant="secondary" className="rounded-full font-mono text-[11px] font-semibold tabular-nums">
                    {r.rating.toFixed(1)}/5
                  </Chip>
                )}
              </p>
              <a
                href={r.channel_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-muted hover:text-accent"
              >
                {r.channel}
              </a>
            </div>
            <a
              href={r.video_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('youtube_review_clicked', { slug: kiteSlug, reviewer: r.reviewer })}
              className="shrink-0 text-xs font-semibold text-accent hover:underline"
            >
              Watch on YouTube →
            </a>
          </div>

          <div className="aspect-video bg-background">
            <iframe
              src={`https://www.youtube.com/embed/${r.video_id}`}
              className="h-full w-full"
              allowFullScreen
              title={r.video_title}
              loading="lazy"
            />
          </div>

          {r.summary ? (
            <div className="p-4">
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">
                Review takeaway
              </p>
              <p className="text-sm leading-relaxed text-foreground/85">{r.summary}</p>
            </div>
          ) : null}
        </Surface>
      ))}
    </div>
  );
}
