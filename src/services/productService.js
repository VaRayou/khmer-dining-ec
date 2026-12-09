import api from './api.js';
import { DEMO_DISHES } from '../data/demoMenu.js';

const PRODUCTS_CACHE_KEY = 'mongo_products_cache';
const FALLBACK_IMAGE = '/img/menu/dish-01.svg';

const toList = (value) => {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(',').map((v) => v.trim()).filter(Boolean);
  return [];
};

/**
 * Normalizes a backend (MongoDB / DRF) document into the frontend dish model.
 * "Product" is still the data-layer name (service compatibility); the customer UI calls it a Dish.
 */
export const mapMongoProduct = (item, idx = 0) => {
  if (!item) return null;
  const id = item.id || item._id || (idx + 1);

  // Authoritative price: top-level price or minimum option price
  let price = 0;
  if (item.price !== undefined && item.price !== null && !isNaN(Number(item.price))) {
    price = Number(item.price);
  } else if (Array.isArray(item.variants) && item.variants.length > 0) {
    const variantPrices = item.variants
      .map((v) => Number(v.price))
      .filter((p) => !isNaN(p) && p > 0);
    if (variantPrices.length > 0) price = Math.min(...variantPrices);
  }

  const images = Array.isArray(item.gallery) && item.gallery.length > 0
    ? item.gallery
    : (Array.isArray(item.images) && item.images.length > 0 ? item.images : [item.image || FALLBACK_IMAGE]);
  const image = item.image || images[0] || FALLBACK_IMAGE;

  const category = item.category || item.category_slug || 'Main Courses';

  // Stock count: top-level stock or aggregated option stock
  let stock = 10;
  if (item.stock !== undefined && item.stock !== null && !isNaN(Number(item.stock))) {
    stock = Number(item.stock);
  } else if (Array.isArray(item.variants) && item.variants.length > 0) {
    stock = item.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
  }

  const markedUnavailable = /sold|unavail/i.test(String(item.availability || ''));
  const inStock = stock > 0 && !markedUnavailable;
  const availability = !inStock ? 'Sold Out' : stock <= 5 ? 'Limited' : 'Available';

  const featured = Boolean(item.featured ?? item.isFeatured ?? item.is_featured ?? false);

  return {
    id,
    _id: id,
    name: item.name || 'Dish',
    nameKh: item.nameKh || item.name_kh || '',
    slug: item.slug || '',
    category,
    price,
    originalPrice: Number(item.originalPrice || item.original_price || price),
    discount: item.discount || '',
    image,
    images,
    gallery: images,
    description: item.description || item.tagline || '',
    shortDescription: item.tagline || item.shortDescription || item.description || '',
    tagline: item.tagline || '',
    ingredients: toList(item.ingredients),
    dietary: toList(item.dietary),
    dietaryVerified: Boolean(item.dietaryVerified),
    spicy: Boolean(item.spicy),
    chefSpecial: Boolean(item.chefSpecial ?? item.chef_special ?? false),
    course: item.course ?? null,
    winePairing: item.winePairing || '',
    specs: item.specs || {},
    variants: Array.isArray(item.variants) ? item.variants : [],
    stock,
    availability,
    status: inStock ? 'In Stock' : 'Out of Stock',
    rating: Number(item.rating) || 4.8,
    createdDate: item.createdDate || item.created_date || item.created_at || '',
    featured,
    isFeatured: featured,
    isRecommended: Boolean(item.isRecommended ?? item.is_recommended ?? true),
  };
};

export const INITIAL_MONGO_PRODUCTS = DEMO_DISHES.map((d, i) => mapMongoProduct(d, i));


const MEMORY_TTL_MS = 30000;
let memoryProducts = null;
let memoryProductsAt = 0;

const readCachedProducts = () => {
  if (Array.isArray(memoryProducts) && memoryProducts.length > 0) return memoryProducts;
  try {
    const parsed = JSON.parse(localStorage.getItem(PRODUCTS_CACHE_KEY) || 'null');
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryProducts = parsed;
      return parsed;
    }
  } catch {
    // Ignore cache read error
  }
  return INITIAL_MONGO_PRODUCTS;
};

export const productService = {
  /** Synchronous cache accessor for instant 0ms route rendering (stale-while-revalidate). */
  getCachedProducts: () => readCachedProducts(),

  /**
   * Fetches products directly from MongoDB collection via backend DRF API.
   */
  getProducts: async (params = {}) => {
    const hasParams = params && Object.keys(params).length > 0;
    if (!hasParams && Array.isArray(memoryProducts) && Date.now() - memoryProductsAt < MEMORY_TTL_MS) {
      return memoryProducts;
    }
    try {
      const res = await api.get('/products/', { params });
      const rawList = Array.isArray(res.data)
        ? res.data
        : (Array.isArray(res.data?.data)
          ? res.data.data
          : (Array.isArray(res.data?.results) ? res.data.results : null));

      if (rawList && rawList.length > 0) {
        const mapped = rawList.map((item, idx) => mapMongoProduct(item, idx)).filter(Boolean);
        if (!hasParams) {
          memoryProducts = mapped;
          memoryProductsAt = Date.now();
        }
        try {
          localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(mapped));
        } catch {
          // Ignore cache write error
        }
        return mapped;
      }
    } catch (err) {
      console.warn('MongoDB /api/products/ request error:', err?.message || err);
    }

    const cached = localStorage.getItem(PRODUCTS_CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // Ignore cache read error
      }
    }
    return INITIAL_MONGO_PRODUCTS;
  },

  /**
   * Fetches single product document by ID from MongoDB.
   */
  getProductById: async (id) => {
    try {
      const res = await api.get(`/products/${id}/`);
      if (res.data && res.data.success && res.data.data) {
        return mapMongoProduct(res.data.data);
      }
    } catch {
      // Offline fallback
    }
    const cached = localStorage.getItem(PRODUCTS_CACHE_KEY);
    const list = cached ? JSON.parse(cached) : INITIAL_MONGO_PRODUCTS;
    const found = list.find((p) => String(p.id) === String(id) || String(p._id) === String(id));
    if (found) return found;
    return null;
  },

  /**
   * Creates a new product document in MongoDB.
   */
  createProduct: async (productData) => {
    try {
      const res = await api.post('/products/', productData);
      if (res.data && res.data.success && res.data.data) {
        return mapMongoProduct(res.data.data);
      }
    } catch {
      // Offline fallback
    }
    const cached = readCachedProducts();
    const newProd = mapMongoProduct({
      id: Date.now().toString(),
      ...productData,
    });
    const updated = [newProd, ...cached];
    localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(updated));
    return newProd;
  },

  /**
   * Updates an existing product document in MongoDB.
   */
  updateProduct: async (id, updatedFields) => {
    try {
      const res = await api.put(`/products/${id}/`, updatedFields);
      if (res.data && res.data.success && res.data.data) {
        return mapMongoProduct(res.data.data);
      }
    } catch {
      // Offline fallback
    }
    const cached = readCachedProducts();
    const updated = cached.map((p) =>
      (String(p.id) === String(id) || String(p._id) === String(id)) ? { ...p, ...updatedFields } : p
    );
    localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(updated));
    const found = updated.find((p) => String(p.id) === String(id) || String(p._id) === String(id));
    return found ? mapMongoProduct(found) : found;
  },

  /**
   * Deletes a product document from MongoDB.
   */
  deleteProduct: async (id) => {
    try {
      await api.delete(`/products/${id}/`);
    } catch {
      // Offline fallback
    }
    const cached = readCachedProducts();
    const filtered = cached.filter((p) => String(p.id) !== String(id) && String(p._id) !== String(id));
    localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(filtered));
    return true;
  },
};


