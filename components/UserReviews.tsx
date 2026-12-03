'use client';

import { useState, useEffect } from 'react';
import { track } from '@vercel/analytics';
import { Alert, Button, Input, Surface } from '@heroui/react';
import type { UserReview } from '@/lib/userReviews';

interface UserReviewsProps {
  kiteSlug: string;
}

function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className={`h-8 w-8 ${star <= value ? 'text-sand' : 'text-default'}`}
        >
          <svg fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export default function UserReviews({ kiteSlug }: UserReviewsProps) {
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [enabled, setEnabled] = useState(false);

  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(0);
  const [experienceLevel, setExperienceLevel] = useState('');
  const [ridingStyle, setRidingStyle] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [website, setWebsite] = useState(''); // honeypot, hidden from people

  useEffect(() => {
    fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kiteSlug]);

  async function fetchReviews() {
    setLoading(true);
    try {
      const res = await fetch(`/api/reviews?slug=${encodeURIComponent(kiteSlug)}`);
      const data: { enabled: boolean; reviews: UserReview[] } = await res.json();
      setEnabled(data.enabled);
      setReviews(data.reviews ?? []);
    } catch {
      setEnabled(false);
    }
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!rating) { setError('Please select a rating'); return; }
    if (!authorName.trim()) { setError('Please enter your name'); return; }
    if (!reviewText.trim()) { setError('Please write a review'); return; }

    setSubmitting(true);
    let failure = '';
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kite_slug: kiteSlug,
          author_name: authorName.trim(),
          rating,
          experience_level: experienceLevel || undefined,
          riding_style: ridingStyle || undefined,
          review_text: reviewText.trim(),
          website,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        failure = data.error ?? 'Failed to submit review. Please try again.';
      }
    } catch {
      failure = 'Failed to submit review. Please try again.';
    }

    if (failure) {
      setError(failure);
      setSubmitting(false);
      return;
    }

    track('user_review_submitted', { slug: kiteSlug, rating });
    setSubmitted(true);
    setSubmitting(false);
    setShowForm(false);
    setAuthorName('');
    setRating(0);
    setExperienceLevel('');
    setRidingStyle('');
    setReviewText('');
    fetchReviews();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-foreground">
          Rider reviews {reviews.length > 0 && `(${reviews.length})`}
        </h3>
        {!showForm && enabled && (
          <Button
            size="sm"
            variant="primary"
            onPress={() => {
              setShowForm(true);
              setSubmitted(false);
            }}
            className="rounded-full px-4"
          >
            Write a review
          </Button>
        )}
      </div>

      {submitted && (
        <Alert status="success" className="rounded-2xl">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>Thanks for adding your review.</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {/* Review Form */}
      {showForm && enabled && (
        <Surface variant="secondary" className="rounded-2xl border border-border p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">Your rating</label>
              <StarInput value={rating} onChange={setRating} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">Name</label>
                <Input
                  type="text"
                  fullWidth
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Your name"
                  maxLength={60}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">Experience level</label>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground"
                >
                  <option value="">Select...</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">Riding style</label>
              <select
                value={ridingStyle}
                onChange={(e) => setRidingStyle(e.target.value)}
                className="min-h-10 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground"
              >
                <option value="">Select...</option>
                <option value="freeride">Freeride</option>
                <option value="freestyle">Freestyle</option>
                <option value="big air">Big Air</option>
                <option value="wave">Wave</option>
                <option value="foiling">Foiling</option>
                <option value="wakestyle">Wakestyle</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">Your review</label>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={4}
                maxLength={2000}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted"
                placeholder="How does it fly, and what wind and board did you ride it on?"
              />
            </div>

            {error && (
              <Alert status="danger" className="rounded-xl">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Description>{error}</Alert.Description>
                </Alert.Content>
              </Alert>
            )}

            <div className="flex gap-2">
              <Button
                type="submit"
                variant="primary"
                isDisabled={submitting}
                className="rounded-xl px-5"
              >
                {submitting ? 'Submitting...' : 'Submit review'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onPress={() => setShowForm(false)}
                className="rounded-xl px-4"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Surface>
      )}

      {/* Existing Reviews */}
      {loading ? (
        <p className="text-xs text-muted">Loading reviews...</p>
      ) : !enabled ? (
        <p className="text-xs italic text-muted">Rider reviews are unavailable right now.</p>
      ) : reviews.length === 0 ? (
        <p className="text-xs text-muted">No rider reviews yet.</p>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <Surface key={review.id} variant="secondary" className="rounded-2xl border border-border p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{review.author_name}</span>
                  <span className="text-xs capitalize text-muted">
                    {review.experience_level} &middot; {review.riding_style}
                  </span>
                </div>
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className={`h-3.5 w-3.5 ${star <= review.rating ? 'text-sand' : 'text-default'}`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
              </div>
              <p className="text-sm text-foreground/85">{review.review_text}</p>
              {review.created_at && (
                <p className="mt-2 text-xs text-muted">
                  {new Date(review.created_at).toLocaleDateString()}
                </p>
              )}
            </Surface>
          ))}
        </div>
      )}
    </div>
  );
}
