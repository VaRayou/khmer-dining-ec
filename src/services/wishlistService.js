/**
 * Wishlist persistence (demo: localStorage). Components go through WishlistContext,
 * never localStorage directly. Swap the bodies for DRF calls (/api/wishlist/) later.
 */
const WISHLIST_KEY = 'nordhavn_wishlist';

export const wishlistService = {
  getIds: () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  },
  saveIds: (ids) => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids.map(String)));
    } catch {
      // Ignore storage errors
    }
  },
};
