import { track } from '@vercel/analytics';
import { ReviewEntry } from '@/lib/types';
import { reviewerForChannel } from '@/lib/reviewers';
import SourceBadge from './SourceBadge';

type YouTubeReview = Extract<ReviewEntry, { source: 'youtube' }>;

export default function YouTubeReviews({ reviews, kiteSlug }: { reviews: YouTubeReview[]; kiteSlug: string }) {
  if (reviews.length === 0) return null;

  return (
    <div className="space-y-6">
      {reviews.map((r, i) => (
        <div key={i} className="bg-surface rounded-lg border border-gray-100 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-slate">
                {r.reviewer}
                <SourceBadge
                  type={reviewerForChannel(r.channel_url)?.type ?? 'unverified'}
                  note={reviewerForChannel(r.channel_url)?.note}
                />
              </p>
              <a
                href={r.channel_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-gray-500 hover:text-ocean"
              >
                {r.channel}
              </a>
            </div>
            <a
              href={r.video_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('youtube_review_clicked', { slug: kiteSlug, reviewer: r.reviewer })}
              className="text-xs text-ocean hover:underline"
            >
              Watch on YouTube →
            </a>
          </div>

          <div className="aspect-video bg-gray-100">
            <iframe
              src={`https://www.youtube.com/embed/${r.video_id}`}
              className="w-full h-full"
              allowFullScreen
              title={r.video_title}
              loading="lazy"
            />
          </div>

          {r.summary ? (
            <div className="p-4">
              <p className="text-xs font-bold tracking-wide uppercase text-gray-500 mb-1">Review takeaway</p>
              <p className="text-sm text-gray-700 leading-relaxed">{r.summary}</p>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
