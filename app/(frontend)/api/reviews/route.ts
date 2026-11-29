import { NextResponse, type NextRequest } from 'next/server';
import { getKiteBySlug } from '@/lib/getKites';
import {
  HOURLY_LIMIT,
  ReviewInputSchema,
  hashIp,
  insertReview,
  listReviews,
  recentCountForIp,
  reviewsEnabled,
} from '@/lib/userReviews';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

// GET /api/reviews?slug=<kite-slug>
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'Missing slug' }, { status: 400 });
  if (!reviewsEnabled) return NextResponse.json({ enabled: false, reviews: [] }, { headers: NO_STORE });

  try {
    const reviews = await listReviews(slug);
    return NextResponse.json({ enabled: true, reviews }, { headers: NO_STORE });
  } catch (err) {
    console.error('[reviews] list failed', err);
    return NextResponse.json({ enabled: false, reviews: [] }, { status: 503, headers: NO_STORE });
  }
}

// POST /api/reviews  { kite_slug, author_name, rating, experience_level?, riding_style?, review_text, website? }
export async function POST(req: NextRequest) {
  if (!reviewsEnabled) {
    return NextResponse.json({ error: 'Reviews are not available right now.' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const parsed = ReviewInputSchema.safeParse(body);
  if (!parsed.success) {
    const honeypot = parsed.error.issues.some((i) => i.path[0] === 'website');
    // Pretend success to bots that fill the hidden field.
    if (honeypot) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid review.' }, { status: 400 });
  }

  if (!(await getKiteBySlug(parsed.data.kite_slug))) {
    return NextResponse.json({ error: 'Unknown kite.' }, { status: 400 });
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const ipHash = hashIp(ip);

  try {
    if ((await recentCountForIp(ipHash)) >= HOURLY_LIMIT) {
      return NextResponse.json(
        { error: 'You have submitted several reviews recently. Please try again later.' },
        { status: 429 },
      );
    }
    await insertReview(parsed.data, ipHash);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error('[reviews] insert failed', err);
    return NextResponse.json({ error: 'Failed to submit review. Please try again.' }, { status: 500 });
  }
}
