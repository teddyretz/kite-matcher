'use client';

import { track } from '@vercel/analytics';
import { Surface } from '@heroui/react';
import { ReviewEntry } from '@/lib/types';
import SourceBadge from './SourceBadge';

type ForumReport = Extract<ReviewEntry, { source: 'forum' }>;

const PLATFORM: Record<ForumReport['platform'], string> = { reddit: 'Reddit', kiteforum: 'Kiteforum' };

export default function OwnerReports({ reports, kiteSlug }: { reports: ForumReport[]; kiteSlug: string }) {
  if (reports.length === 0) return null;
  const owners = reports.reduce((n, r) => n + r.owner_count, 0);

  return (
    <div>
      <div className="mb-1 flex items-center gap-3">
        <h2 className="text-sm font-bold text-foreground">Owner reports</h2>
        <SourceBadge type="owner" />
      </div>
      <p className="mb-4 text-xs text-muted">
        {owners} owner{owners === 1 ? '' : 's'} across {reports.length} public thread{reports.length === 1 ? '' : 's'}.
        Owner posts are anecdotal and are not used in the rating.
      </p>
      <div className="space-y-4">
        {reports.map((r) => (
          <Surface key={r.thread_url} variant="secondary" className="rounded-2xl border border-border p-4">
            <a
              href={r.thread_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('owner_report_clicked', { slug: kiteSlug, platform: r.platform })}
              className="text-sm font-semibold text-accent hover:underline"
            >
              {r.thread_title}
            </a>
            <p className="mt-0.5 text-xs text-muted">
              {PLATFORM[r.platform]} · {r.posted} · {r.owner_count} owner{r.owner_count === 1 ? '' : 's'}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/85">{r.summary}</p>
            <blockquote className="mt-2 border-l-2 border-border pl-3 text-xs italic text-muted">
              &quot;{r.excerpt}&quot;
            </blockquote>
          </Surface>
        ))}
      </div>
    </div>
  );
}
