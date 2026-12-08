import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { wishlistService } from '../services/wishlistService';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const [ids, setIds] = useState(() => wishlistService.getIds());

  const toggle = useCallback((id) => {
    setIds((prev) => {
      const key = String(id);
      const next = prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key];
      wishlistService.saveIds(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ ids, count: ids.length, has: (id) => ids.includes(String(id)), toggle }),
    [ids, toggle]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within a WishlistProvider');
  return ctx;
}
