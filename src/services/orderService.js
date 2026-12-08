import api from './api.js';
import { DEMO_ORDERS } from '../data/demoMenu.js';

const ORDERS_CACHE_KEY = 'mongo_orders_cache';

/** Restaurant order lifecycle (display values stored in orderStatus). */
export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];


const LEGACY_STATUS_MAP = {
  PROCESSING: 'Preparing',
  SHIPPED: 'Out for Delivery',
  COMPLETED: 'Delivered',
  PAID: 'Confirmed',
  CANCELED: 'Cancelled',
};

/** Maps backend / legacy status strings onto the restaurant lifecycle. */
export const normalizeOrderStatus = (value) => {
  const raw = String(value || 'Pending').trim();
  const exact = ORDER_STATUSES.find((s) => s.toLowerCase() === raw.toLowerCase());
  if (exact) return exact;
  return LEGACY_STATUS_MAP[raw.toUpperCase()] || 'Pending';
};

/**
 * Normalizes MongoDB order document schema into frontend order model.
 */
export const mapMongoOrder = (o, idx = 0) => {
  if (!o) return null;
  const id = o.order_number || o.orderId || o.id || o._id || `ORD-${idx + 1}`;
  const total = Number(o.pricing?.total_usd ?? o.total ?? 0);
  const subtotal = Number(o.pricing?.subtotal_usd ?? o.subtotal ?? total);
  const shippingFee = Number(o.pricing?.shipping_usd ?? o.shippingFee ?? o.deliveryFee ?? 0);

  let shippingAddress = 'Phnom Penh, Cambodia';
  if (o.shipping_address) {
    if (typeof o.shipping_address === 'string') {
      shippingAddress = o.shipping_address;
    } else if (o.shipping_address.street) {
      shippingAddress = `${o.shipping_address.street}, ${o.shipping_address.city || 'Phnom Penh'}`;
    }
  } else if (o.shippingAddress) {
    shippingAddress = o.shippingAddress;
  }

  const rawStatus = String(o.status || o.orderStatus || 'PENDING').toUpperCase();
  const orderStatus = normalizeOrderStatus(o.status || o.orderStatus);
  let paymentStatus = o.payment_status || o.paymentStatus || 'Pending';
  if (['PAID', 'DELIVERED', 'SHIPPED', 'COMPLETED'].includes(rawStatus)) {
    paymentStatus = 'Paid';
  }

  return {
    id,
    _id: o.id || o._id || id,
    orderNumber: id,
    customerName: o.customer_name || o.customerName || o.shipping_address?.recipient_name || 'Customer',
    customerEmail: o.customer_email || o.customerEmail || 'customer@example.com',
    customerPhone: o.customer_phone || o.customerPhone || o.shipping_address?.phone || '',
    shippingAddress,
    date: String(o.created_at || o.createdAt || '').substring(0, 10) || 'Recently',
    total,
    subtotal,
    shippingFee,
    paymentMethod: o.payment_method || o.paymentMethod || 'Bakong KHQR',
    paymentStatus,
    orderStatus,
    items: Array.isArray(o.items) ? o.items : [],
    fulfilment: o.fulfilment || o.deliveryMethod || 'delivery',
    notes: o.notes || '',
  };
};

export const INITIAL_MONGO_ORDERS = DEMO_ORDERS.map((o, i) => mapMongoOrder(o, i));

const readCachedOrders = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(ORDERS_CACHE_KEY) || 'null');
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Ignore cache read error
  }
  return INITIAL_MONGO_ORDERS;
};

export const orderService = {
  /**
   * Fetches orders directly from MongoDB collection via backend DRF API.
   */
  getOrders: async (params = {}) => {
    try {
      const res = await api.get('/orders/', { params });
      const rawList = Array.isArray(res.data)
        ? res.data
        : (Array.isArray(res.data?.data)
          ? res.data.data
          : (Array.isArray(res.data?.results) ? res.data.results : null));

      if (rawList && rawList.length > 0) {
        const mapped = rawList.map((o, idx) => mapMongoOrder(o, idx)).filter(Boolean);
        try {
          localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(mapped));
        } catch {
          // Ignore cache write error
        }
        return mapped;
      }
    } catch (err) {
      console.warn('MongoDB /api/orders/ request error:', err?.message || err);
    }

    const cached = localStorage.getItem(ORDERS_CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length === 5) {
          const sum = parsed.reduce((acc, o) => acc + (Number(o.total || o.pricing?.total_usd) || 0), 0);
          if (sum <= 2000) return parsed;
        }
        localStorage.removeItem(ORDERS_CACHE_KEY);
      } catch {
        localStorage.removeItem(ORDERS_CACHE_KEY);
      }
    }
    return INITIAL_MONGO_ORDERS;
  },

  /**
   * Fetches single order document by ID from MongoDB.
   */
  getOrderById: async (id) => {
    try {
      const res = await api.get(`/orders/${id}/`);
      if (res.data && res.data.success && res.data.data) {
        return mapMongoOrder(res.data.data);
      }
    } catch {
      // Offline fallback
    }
    const cached = localStorage.getItem(ORDERS_CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        const found = parsed.find((o) => String(o.id) === String(id) || String(o.orderNumber) === String(id));
        if (found) return found;
      } catch {
        // Ignore cache read error
      }
    }
    return null;
  },

  /**
   * Creates an order in MongoDB via POST /api/orders/ (triggers live kitchen queue & Telegram alert).
   */
  createOrder: async (orderData) => {
    try {
      const res = await api.post('/orders/', orderData);
      const created = res.data?.data || res.data;
      if (created) {
        const mapped = mapMongoOrder(created);
        try {
          const cached = readCachedOrders();
          localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify([mapped, ...cached]));
        } catch {
          // Ignore cache write error
        }
        return mapped;
      }
    } catch (err) {
      console.warn('MongoDB POST /api/orders/ failed:', err?.response?.data || err?.message || err);
    }
    const cached = readCachedOrders();
    const newOrd = mapMongoOrder({
      id: `ORD-${Date.now().toString().slice(-6)}`,
      ...orderData,
    });
    localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify([newOrd, ...cached]));
    return newOrd;
  },

  /**
   * Updates order delivery and payment status in MongoDB.
   */
  updateOrderStatus: async (id, status, paymentStatus = null) => {
    const payload = { orderStatus: status };
    if (paymentStatus) payload.paymentStatus = paymentStatus;
    try {
      const res = await api.patch(`/orders/${id}/status/`, payload);
      if (res.data && res.data.success && res.data.data) {
        return mapMongoOrder(res.data.data);
      }
    } catch {
      // Offline fallback
    }
    const cached = readCachedOrders();
    const updated = cached.map((o) => {
      if (String(o.id) === String(id) || String(o.orderNumber) === String(id)) {
        return {
          ...o,
          orderStatus: status,
          paymentStatus: paymentStatus || (status === 'Delivered' ? 'Paid' : o.paymentStatus),
        };
      }
      return o;
    });
    localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(updated));
    return updated.find((o) => String(o.id) === String(id) || String(o.orderNumber) === String(id));
  },

  /**
   * Guest self-cancellation (only allowed while Pending/Confirmed; auto-restocks & refunds).
   */
  cancelOrder: async (id, reason = '') => {
    const res = await api.post(`/orders/${id}/cancel/`, { reason });
    if (res.data?.success && res.data?.data) {
      return mapMongoOrder(res.data.data);
    }
    throw new Error(res.data?.message || 'Unable to cancel this order.');
  },

  /**
   * Deletes an order document from MongoDB.
   */
  deleteOrder: async (id) => {
    try {
      await api.delete(`/orders/${id}/`);
    } catch {
      // Offline fallback
    }
    const cached = readCachedOrders();
    const filtered = cached.filter((o) => String(o.id) !== String(id) && String(o.orderNumber) !== String(id));
    localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(filtered));
    return true;
  },
};

