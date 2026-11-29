import { createHash } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { z } from 'zod';

// Rider-submitted reviews, stored in the Neon Postgres database that the
// Vercel Neon integration connects to this project (DATABASE_URL).
// Server-only: never import this from a client component.

export interface UserReview {
  id: string;
  kite_slug: string;
  author_name: string;
  rating: number; // 1-5
  experience_level: string;
  riding_style: string;
  review_text: string;
  created_at: string;
}

export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export const RIDING_STYLES = ['freeride', 'freestyle', 'big air', 'wave', 'foiling', 'wakestyle'] as const;

export const ReviewInputSchema = z.object({
  kite_slug: z.string().min(1).max(120),
  author_name: z.string().trim().min(1, 'Please enter your name').max(60, 'Name is too long'),
  rating: z.number().int().min(1, 'Please select a rating').max(5),
  experience_level: z.enum(EXPERIENCE_LEVELS).optional(),
  riding_style: z.enum(RIDING_STYLES).optional(),
  review_text: z
    .string()
    .trim()
    .min(20, 'Please write at least a couple of sentences')
    .max(2000, 'Review is too long (2,000 characters max)'),
  // Honeypot: a hidden field real visitors never fill in.
  website: z.string().max(0).optional(),
});

export type ReviewInput = z.infer<typeof ReviewInputSchema>;

/** Max reviews accepted from one visitor (hashed IP) per rolling hour. */
const HOURLY_LIMIT = 3;

export const reviewsEnabled = Boolean(process.env.DATABASE_URL);

function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  return neon(url);
}

let tableReady: Promise<void> | null = null;

/** Creates the table on first use, so no separate migration step is needed. */
function ensureTable(): Promise<void> {
  tableReady ??= (async () => {
    const q = sql();
    await q`
      CREATE TABLE IF NOT EXISTS user_reviews (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        kite_slug TEXT NOT NULL,
        author_name TEXT NOT NULL,
        rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
        experience_level TEXT NOT NULL DEFAULT 'not specified',
        riding_style TEXT NOT NULL DEFAULT 'not specified',
        review_text TEXT NOT NULL,
        ip_hash TEXT,
        hidden BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
    await q`CREATE INDEX IF NOT EXISTS user_reviews_kite_slug_idx ON user_reviews (kite_slug, created_at DESC)`;
  })().catch((err) => {
    tableReady = null; // retry on the next request
    throw err;
  });
  return tableReady;
}

/** One-way hash so we can rate-limit without storing raw IP addresses. */
export function hashIp(ip: string): string {
  const salt = process.env.REVIEW_IP_SALT ?? 'findmykite-reviews';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

export async function listReviews(kiteSlug: string): Promise<UserReview[]> {
  await ensureTable();
  const rows = await sql()`
    SELECT id, kite_slug, author_name, rating, experience_level, riding_style, review_text, created_at
    FROM user_reviews
    WHERE kite_slug = ${kiteSlug} AND hidden = FALSE
    ORDER BY created_at DESC
    LIMIT 100`;
  return rows.map((r) => ({
    ...(r as Omit<UserReview, 'created_at'>),
    created_at: new Date(r.created_at as string).toISOString(),
  }));
}

export async function recentCountForIp(ipHash: string): Promise<number> {
  await ensureTable();
  const rows = await sql()`
    SELECT COUNT(*)::int AS n FROM user_reviews
    WHERE ip_hash = ${ipHash} AND created_at > NOW() - INTERVAL '1 hour'`;
  return (rows[0]?.n as number) ?? 0;
}

export async function insertReview(input: ReviewInput, ipHash: string): Promise<void> {
  await ensureTable();
  await sql()`
    INSERT INTO user_reviews (kite_slug, author_name, rating, experience_level, riding_style, review_text, ip_hash)
    VALUES (
      ${input.kite_slug},
      ${input.author_name},
      ${input.rating},
      ${input.experience_level ?? 'not specified'},
      ${input.riding_style ?? 'not specified'},
      ${input.review_text},
      ${ipHash}
    )`;
}

export { HOURLY_LIMIT };
