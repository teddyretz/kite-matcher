import { z } from 'zod';

const SkillLevel = z.enum(['beginner', 'intermediate', 'advanced']);
const BarType = z.enum(['high-y', 'low-v', 'both']);
const TurningSpeed = z.enum(['slow', 'medium', 'medium-fast', 'fast', 'very-fast']);
const Relaunch = z.enum(['easy', 'medium', 'hard']);
const AspectRatio = z.enum(['low', 'medium', 'medium-high', 'high', 'very-high']);
const CanopyShape = z.enum(['c', 'open-c', 'hybrid', 'delta', 'bow', 'foil']);
const BarPressure = z.enum(['light', 'medium', 'heavy']);
const FlyingStyle = z.enum(['sheet-and-go', 'balanced', 'active']);

const DisciplineScores = z.object({
  freeride: z.number().min(0).max(100),
  big_air: z.number().min(0).max(100),
  wave: z.number().min(0).max(100),
  foil: z.number().min(0).max(100),
  freestyle: z.number().min(0).max(100),
});

const YouTubeReview = z.object({
  source: z.literal('youtube'),
  reviewer: z.string(),
  channel: z.string(),
  channel_url: z.string(),
  video_id: z.string(),
  video_title: z.string(),
  video_url: z.string(),
  excerpt: z.string(),
  verdict: z.string(),
  summary: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  full_transcript: z.string().optional(),
});

// An owner-written thread on Reddit or Kiteforum, read and approved by a human
// before it goes in. Shown as owner reports; never feeds structured_review.
const ForumReport = z.object({
  source: z.literal('forum'),
  platform: z.enum(['reddit', 'kiteforum']),
  thread_url: z.string().url(),
  thread_title: z.string(),
  posted: z.string().regex(/^\d{4}-\d{2}$/, 'posted must be YYYY-MM'),
  kite_year_discussed: z.number().int().nullable(),
  owner_count: z.number().int().min(1),
  excerpt: z.string().max(300),
  summary: z.string(),
  approved_by: z.string(),
});

const ReviewEntry = z.discriminatedUnion('source', [YouTubeReview, ForumReport]);

export const CategoryScoresSchema = z.object({
  boosting: z.number().min(1).max(10),
  hangtime: z.number().min(1).max(10),
  looping: z.number().min(1).max(10),
  confidence: z.number().min(1).max(10),
  low_end: z.number().min(1).max(10),
  freeride: z.number().min(1).max(10),
  wave_drift: z.number().min(1).max(10),
});

export const ScorecardSourceSchema = z.enum(['jason-montreal', 'review-inferred']);

const StructuredReview = z.object({
  rating: z.number().min(0).max(5),
  summary: z.string(),
  pros: z.array(z.string()),
  cons: z.array(z.string()),
  best_for: z.string(),
  not_for: z.string(),
  rec_blurb: z.string(),
  sources: z.array(z.string()),
  category_scores: CategoryScoresSchema.optional(),
  scorecard_source: ScorecardSourceSchema.optional(),
});

const BuyLink = z.object({
  retailer: z.string(),
  url: z.string(),
  price: z.number(),
  type: z.enum(['direct_product', 'search_fallback']).optional(),
});

const UsedLink = z.object({
  source: z.string(),
  url: z.string(),
});

export const KiteSchema = z.object({
  id: z.string(),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'slug must be lowercase letters, digits, hyphens'),
  brand: z.string(),
  model: z.string(),
  year: z.number().int(),
  image: z.string(),

  discipline_scores: DisciplineScores,
  canopy_shape: CanopyShape,
  bar_pressure: BarPressure,
  flying_style: FlyingStyle,
  style_tags: z.array(z.string()),
  skill_level: z.array(SkillLevel),

  discontinued: z.boolean().optional(),
  snow_kite: z.boolean().optional(),
  teds_pick: z.boolean().optional(),

  aspect_ratio: AspectRatio,
  strut_count: z.number().int().min(0),
  bar_type: BarType,
  aluula: z.boolean(),
  brainchild: z.boolean(),
  turning_speed: TurningSpeed,
  low_end_power: z.number().min(0).max(10),
  depower_range: z.number().min(0).max(10),
  relaunch: Relaunch,
  wind_range_low: z.number(),
  wind_range_high: z.number(),
  sizes: z.array(z.number()),
  price_new: z.number(),
  price_new_aluula: z.number().optional(),

  summary: z.string(),
  best_for: z.string(),

  reviews: z.array(ReviewEntry),
  structured_review: StructuredReview.nullable().optional(),

  buy_links: z.object({
    new: z.array(BuyLink),
    used: z.array(UsedLink),
  }),
});

export type ValidatedKite = z.infer<typeof KiteSchema>;
