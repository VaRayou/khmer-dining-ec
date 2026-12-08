import api from './api';

const REVIEWS_KEY = 'yeak_reviews';

const DEFAULT_REVIEWS = [
  {
    id: 'rev-1',
    productId: '5',
    author: 'Sovannary M.',
    rating: 5,
    comment: 'Silky coconut cream and fragrant kaffir lime — the most refined Amok Trey in Phnom Penh.',
    createdAt: '2026-12-02T12:30:00Z',
  },
  {
    id: 'rev-2',
    productId: '6',
    author: 'Claire L.',
    rating: 5,
    comment: 'Fresh green Kampot peppercorns pop with heat and aroma over sweet Kep blue crab.',
    createdAt: '2026-12-03T13:15:00Z',
  },
  {
    id: 'rev-3',
    productId: '1',
    author: 'Vireak R.',
    rating: 5,
    comment: 'Bright tamarind-lime balance with toasted peanuts and crisp green mango — wonderful opening course.',
    createdAt: '2026-12-04T11:45:00Z',
  },
];

const readLocal = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(REVIEWS_KEY) || 'null');
    return Array.isArray(raw) ? raw : DEFAULT_REVIEWS;
  } catch {
    return DEFAULT_REVIEWS;
  }
};

const writeLocal = (list) => {
  try { localStorage.setItem(REVIEWS_KEY, JSON.stringify(list)); } catch { /* ignore */ }
};

export const reviewService = {
  getReviews: async (productId) => {
    const pid = String(productId);
    try {
      const res = await api.get(`/reviews/?product_id=${encodeURIComponent(pid)}`);
      const live = Array.isArray(res.data?.data) ? res.data.data : [];
      if (live.length > 0) return live;
      return DEFAULT_REVIEWS.filter((r) => String(r.productId) === pid);
    } catch {
      return readLocal().filter((r) => String(r.productId) === pid);
    }
  },

  addReview: async ({ productId, author, rating, comment }) => {
    const payload = {
      product_id: String(productId),
      productId: String(productId),
      author: author || 'Guest',
      rating: Number(rating) || 5,
      comment,
    };
    try {
      const res = await api.post('/reviews/', payload);
      return res.data?.data || res.data || { ...payload, id: `rev-${Date.now()}`, createdAt: new Date().toISOString() };
    } catch {
      const next = { ...payload, id: `rev-${Date.now()}`, createdAt: new Date().toISOString() };
      const all = [next, ...readLocal()];
      writeLocal(all);
      return next;
    }
  },
};
