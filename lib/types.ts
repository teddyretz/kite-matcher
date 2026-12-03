export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type BarType = 'high-y' | 'low-v' | 'both';
export type TurningSpeed = 'slow' | 'medium' | 'medium-fast' | 'fast' | 'very-fast';
export type RelaunchDifficulty = 'easy' | 'medium' | 'hard';
export type AspectRatio = 'low' | 'medium' | 'medium-high' | 'high' | 'very-high';
export type CanopyShape = 'c' | 'open-c' | 'hybrid' | 'delta' | 'bow' | 'foil';
export type BarPressure = 'light' | 'medium' | 'heavy';
export type FlyingStyle = 'sheet-and-go' | 'balanced' | 'active';
export type DisciplineKey = 'freeride' | 'big_air' | 'wave' | 'foil' | 'freestyle';

export interface DisciplineScores {
  freeride: number;
  big_air: number;
  wave: number;
  foil: number;
  freestyle: number;
}

export type CategoryScoreKey =
  | 'boosting'
  | 'hangtime'
  | 'looping'
  | 'confidence'
  | 'low_end'
  | 'freeride'
  | 'wave_drift';

export type CategoryScores = Record<CategoryScoreKey, number>;

export type ScorecardSource = 'jason-montreal' | 'review-inferred' | 'spec-inferred';

export interface StructuredReview {
  rating: number;
  summary: string;
  pros: string[];
  cons: string[];
  best_for: string;
  not_for: string;
  rec_blurb: string;
  sources: string[];
  category_scores?: CategoryScores;
  scorecard_source?: 'jason-montreal' | 'review-inferred';
}

export type ReviewEntry =
  | {
      source: 'youtube';
      reviewer: string;
      channel: string;
      channel_url: string;
      video_id: string;
      video_title: string;
      video_url: string;
      excerpt: string;
      verdict: string;
      summary?: string;
      rating?: number;
      full_transcript?: string;
    }
  | {
      source: 'forum';
      platform: 'reddit' | 'kiteforum';
      thread_url: string;
      thread_title: string;
      posted: string;
      kite_year_discussed: number | null;
      owner_count: number;
      excerpt: string;
      summary: string;
      approved_by: string;
    };

export interface BuyLink {
  retailer: string;
  url: string;
  price: number;
  type?: 'direct_product' | 'search_fallback';
}

export interface Kite {
  id: string;
  slug: string;
  brand: string;
  model: string;
  year: number;
  image: string;

  // Discipline & character
  discipline_scores: DisciplineScores;
  canopy_shape: CanopyShape;
  bar_pressure: BarPressure;
  flying_style: FlyingStyle;
  style_tags: string[];
  skill_level: SkillLevel[];
  discontinued?: boolean;
  snow_kite?: boolean;
  teds_pick?: boolean;

  // Specs
  aspect_ratio: AspectRatio;
  strut_count: number;
  bar_type: BarType;
  aluula: boolean;
  brainchild: boolean;
  turning_speed: TurningSpeed;
  low_end_power: number;
  depower_range: number;
  relaunch: RelaunchDifficulty;
  wind_range_low: number;
  wind_range_high: number;
  sizes: number[];
  price_new: number;
  price_new_aluula?: number;

  // Content
  summary: string;
  best_for: string;

  // Reviews — array of mixed entry types
  reviews: ReviewEntry[];

  // Structured review derived from YouTube transcripts
  structured_review?: StructuredReview;

  // Shopping
  buy_links: {
    new: BuyLink[];
    used: { source: string; url: string }[];
  };
}

/** Minimal catalog identity used by the global compare drawer. */
export type KiteSummary = Pick<Kite, 'slug' | 'brand' | 'model' | 'year'>;
