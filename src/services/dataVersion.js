/**
 * One-time storage migration for the NORDHAVN restaurant rebrand.
 *
 * Earlier versions of this app cached a camera/apparel catalogue under the same
 * localStorage keys. If a visitor still has that cache, the storefront would keep
 * showing it, so we drop the legacy catalogue/order/cart caches once.
 * Users / auth sessions are never touched.
 *
 * This lives in the services layer so UI components never touch localStorage.
 */
export const DATA_VERSION_KEY = 'nordhavn_data_version';
export const DATA_VERSION = 'restaurant-v6';

const LEGACY_KEYS = [
  'mongo_products_cache',
  'mongo_categories_cache',
  'mongo_orders_cache',
  'eshopper_cart',
];

export function migrateLegacyStorage() {
  try {
    if (typeof localStorage === 'undefined') return;
    if (localStorage.getItem(DATA_VERSION_KEY) === DATA_VERSION) return;
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
    localStorage.setItem(DATA_VERSION_KEY, DATA_VERSION);
  } catch {
    // Storage unavailable (private mode etc.) - nothing to migrate.
  }
}
