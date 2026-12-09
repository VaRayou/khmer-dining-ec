import api from './api.js';
import { DEMO_CATEGORIES } from '../data/demoMenu.js';

const CATEGORIES_CACHE_KEY = 'mongo_categories_cache';

/**
 * Normalizes MongoDB category document schema into frontend category model.
 */
export const mapMongoCategory = (c, idx = 0) => {
  if (!c) return null;
  const id = c.id || c._id || (idx + 1);
  const bannerImage = c.banner_image || c.bannerImage || c.image || '/img/menu/dish-01.svg';
  return {
    id,
    _id: id,
    name: c.name || c.catename || 'Category',
    catename: c.catename || c.name || 'Category',
    catetitle: c.catetitle || c.description || '',
    slug: c.slug || '',
    description: c.description || c.catetitle || '',
    status: c.status || 'Active',
    bannerImage,
    image: bannerImage,
    icon: c.icon || 'fas fa-th-large',
  };
};

export const INITIAL_MONGO_CATEGORIES = DEMO_CATEGORIES.map((c, i) => mapMongoCategory({ ...c, banner_image: c.image, status: 'Active' }, i));

const MEMORY_TTL_MS = 30000;
let memoryCategories = null;
let memoryCategoriesAt = 0;

const readCachedCategories = () => {
  if (Array.isArray(memoryCategories) && memoryCategories.length > 0) return memoryCategories;
  try {
    const parsed = JSON.parse(localStorage.getItem(CATEGORIES_CACHE_KEY) || 'null');
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryCategories = parsed;
      return parsed;
    }
  } catch {
    // Ignore cache read errors
  }
  return INITIAL_MONGO_CATEGORIES;
};

const writeCachedCategories = (list) => {
  memoryCategories = list;
  memoryCategoriesAt = Date.now();
  try {
    localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(list));
  } catch {
    // Ignore cache write errors
  }
};
export const categoryService = {
  /** Synchronous cache accessor for instant 0ms route rendering (stale-while-revalidate). */
  getCachedCategories: () => readCachedCategories(),

  /**
   * Fetches categories directly from MongoDB collection via backend DRF API.
   */
  getCategories: async (params = {}) => {
    const hasParams = params && Object.keys(params).length > 0;
    if (!hasParams && Array.isArray(memoryCategories) && Date.now() - memoryCategoriesAt < MEMORY_TTL_MS) {
      return memoryCategories;
    }
    try {
      const res = await api.get('/categories/', { params });
      const rawList = Array.isArray(res.data)
        ? res.data
        : (Array.isArray(res.data?.data)
          ? res.data.data
          : (Array.isArray(res.data?.results) ? res.data.results : null));

      if (rawList && rawList.length > 0) {
        const mapped = rawList.map((c, idx) => mapMongoCategory(c, idx)).filter(Boolean);
        if (!hasParams) {
          memoryCategories = mapped;
          memoryCategoriesAt = Date.now();
        }
        try {
          localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(mapped));
        } catch {
          // Ignore cache write errors
        }
        return mapped;
      }
    } catch (err) {
      console.warn('MongoDB /api/categories/ request:', err?.message || err);
    }

    const cached = localStorage.getItem(CATEGORIES_CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        // Return cached categories when valid (legacy storefront data is cleared by dataVersion migration)
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Ignore cache read errors
      }
    }

    try {
      localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(INITIAL_MONGO_CATEGORIES));
    } catch {
      // Ignore cache write errors
    }

    return INITIAL_MONGO_CATEGORIES;
  },

  /**
   * Fetches single category by ID from MongoDB.
   */
  getCategoryById: async (id) => {
    try {
      const res = await api.get(`/categories/${id}/`);
      if (res.data && res.data.success && res.data.data) {
        return mapMongoCategory(res.data.data);
      }
    } catch (err) {
      console.warn(`MongoDB /api/categories/${id}/ request:`, err.message);
    }
    return null;
  },

  /**
   * Creates a category. Falls back to the local demo cache when the API is unavailable.
   */
  createCategory: async (categoryData) => {
    try {
      const res = await api.post('/categories/', categoryData);
      if (res.data && res.data.success && res.data.data) {
        return mapMongoCategory(res.data.data);
      }
    } catch {
      // Offline fallback
    }
    const list = readCachedCategories();
    const created = mapMongoCategory({ id: `cat-${Date.now()}`, ...categoryData });
    writeCachedCategories([...list, created]);
    return created;
  },

  /**
   * Updates a category. Falls back to the local demo cache when the API is unavailable.
   */
  updateCategory: async (id, updatedFields) => {
    try {
      const res = await api.put(`/categories/${id}/`, updatedFields);
      if (res.data && res.data.success && res.data.data) {
        return mapMongoCategory(res.data.data);
      }
    } catch {
      // Offline fallback
    }
    const list = readCachedCategories();
    let updated = null;
    const next = list.map((c) => {
      if (String(c.id) === String(id) || String(c._id) === String(id)) {
        updated = mapMongoCategory({ ...c, ...updatedFields, id: c.id });
        return updated;
      }
      return c;
    });
    writeCachedCategories(next);
    return updated;
  },

  /**
   * Deletes a category. Falls back to the local demo cache when the API is unavailable.
   */
  deleteCategory: async (id) => {
    try {
      const res = await api.delete(`/categories/${id}/`);
      return res.data?.success ?? true;
    } catch {
      // Offline fallback
    }
    const list = readCachedCategories();
    writeCachedCategories(list.filter((c) => String(c.id) !== String(id) && String(c._id) !== String(id)));
    return true;
  },
};
