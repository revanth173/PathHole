import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface FeedbackFormProps {
  onSubmit: (rating: number, comment: string) => Promise<void>;
}

export function FeedbackForm({ onSubmit }: FeedbackFormProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || comment.trim().length < 8) {
      setError('Please write a brief review of at least 8 characters.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(rating, comment);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
    >
      <div>
        <h3 className="text-base font-semibold text-slate-900">
          Rate Completed Road Repair
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Your public rating helps Panchayat authorities evaluate contractor quality.
        </p>
      </div>

      <div>
        <span className="block text-xs font-medium text-slate-700 mb-2">
          Quality Rating
        </span>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((star) => {
            const active = (hoverRating || rating) >= star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                aria-label={`Rate ${star} out of 5 stars`}
                className="p-1 rounded hover:bg-slate-100 transition-colors"
              >
                <Star
                  className={`w-6 h-6 ${
                    active
                      ? 'text-amber-500 fill-amber-500'
                      : 'text-slate-300'
                  }`}
                />
              </button>
            );
          })}
          <span className="ml-2 text-xs font-mono font-medium text-slate-600 tabular-nums">
            {rating} / 5
          </span>
        </div>
      </div>

      <div>
        <label
          htmlFor="citizen-feedback-comment"
          className="block text-xs font-medium text-slate-700 mb-1.5"
        >
          Inspection Notes & Citizen Review
        </label>
        <textarea
          id="citizen-feedback-comment"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Describe surface smoothness, drainage, and safety after repair..."
          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#142B49]/20 focus:border-[#142B49]"
        />
      </div>

      {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="px-4 py-2 rounded-lg bg-[#142B49] text-white text-sm font-medium hover:bg-[#0F2138] disabled:opacity-60 transition-colors"
      >
        {submitting ? 'Submitting Review...' : 'Submit Public Feedback'}
      </button>
    </form>
  );
}
