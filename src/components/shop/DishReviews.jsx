import React, { useEffect, useMemo, useState } from 'react';
import { Star, Send } from 'lucide-react';
import { reviewService } from '../../services/reviewService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

function DishReviews({ productId }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [reviews, setReviews] = useState([]);
  const [author, setAuthor] = useState(user?.name || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    reviewService.getReviews(productId).then((list) => {
      if (alive) setReviews(list);
    });
    return () => { alive = false; };
  }, [productId]);

  const avg = useMemo(() => {
    if (reviews.length === 0) return 5.0;
    return reviews.reduce((s, r) => s + (Number(r.rating) || 5), 0) / reviews.length;
  }, [reviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    const created = await reviewService.addReview({
      productId,
      author: author.trim() || user?.name || 'Guest',
      rating,
      comment: comment.trim(),
    });
    setReviews((prev) => [created, ...prev]);
    setComment('');
    setSubmitting(false);
  };

  return (
    <section className="nh-reviews" aria-label="Guest reviews">
      <div className="nh-reviews__head">
        <div>
          <span className="nh-label">{t('reviews.label')}</span>
          <h2 className="nh-h2" style={{ marginTop: 10 }}>{t('reviews.title')}</h2>
        </div>
        <div className="nh-reviews__score">
          <strong>{avg.toFixed(1)}</strong>
          <div>
            <div className="nh-stars" aria-label={`${avg.toFixed(1)} out of 5 stars`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} size={14} fill={n <= Math.round(avg) ? '#d4b57c' : 'none'} color="#d4b57c" />
              ))}
            </div>
            <span>{reviews.length} guest note{reviews.length === 1 ? '' : 's'}</span>
          </div>
        </div>
      </div>

      <div className="nh-reviews__grid">
        <div className="nh-reviews__list">
          {reviews.length === 0 ? (
            <p className="nh-muted">Be the first guest to share a tasting note for this dish.</p>
          ) : (
            reviews.map((r) => (
              <article key={r.id || r._id} className="nh-review-card">
                <div className="nh-review-card__top">
                  <strong>{r.author}</strong>
                  <div className="nh-stars">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={13} fill={n <= (Number(r.rating) || 5) ? '#d4b57c' : 'none'} color="#d4b57c" />
                    ))}
                  </div>
                </div>
                <p>{r.comment}</p>
                <small>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'Recently'}</small>
              </article>
            ))
          )}
        </div>

        <form className="nh-form-card nh-review-form" onSubmit={handleSubmit}>
          <span className="nh-input-label" style={{ marginBottom: 14 }}>{t('reviews.write')}</span>
          <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <label className="nh-input-label" htmlFor="rev-author">Your name</label>
              <input
                id="rev-author"
                className="nh-input"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Kosal Vorn"
              />
            </div>
            <div>
              <span className="nh-input-label">Rating</span>
              <div className="nh-star-pick" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} stars`}
                    onClick={() => setRating(n)}
                    className={n <= rating ? 'is-on' : ''}
                  >
                    <Star size={18} fill={n <= rating ? '#d4b57c' : 'none'} color="#d4b57c" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="nh-input-label" htmlFor="rev-comment">Tasting note *</label>
              <textarea
                id="rev-comment"
                className="nh-textarea"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your impression of the aroma, balance, and presentation…"
                required
              />
            </div>
            <button type="submit" className="nh-btn nh-btn--gold" disabled={submitting || !comment.trim()}>
              <Send size={13} /> {submitting ? 'Posting…' : t('reviews.submit')}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default DishReviews;
