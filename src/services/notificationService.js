import api from './api';

const STORAGE_KEY = 'eshopper_notifications_cache';
const UNREAD_COUNT_KEY = 'eshopper_unread_count';

// Event Pub/Sub for real-time notification synchronization across components
const listeners = new Set();

const notifyListeners = (event, data) => {
  listeners.forEach((listener) => {
    try {
      listener(event, data);
    } catch (err) {
      console.error('Error in notification listener:', err);
    }
  });
};

// Initial demonstration notifications for fallback and zero-delay UI rendering
const DEMO_NOTIFICATIONS = [
  {
    id: 'notif-inv-001',
    title: 'Low Stock Alert: SONY-A7M4-PRO-BODY',
    message: 'Sony Alpha a7 IV Mirrorless Camera has only 3 units in stock (threshold: 8). Supplier lead time: 7 days.',
    type: 'inventory',
    category: 'inventory',
    priority: 'urgent',
    is_read: false,
    link: '/admin/inventory',
    metadata: { sku: 'SONY-A7M4-PRO-BODY', stock: 3, reorder: 8 },
    created_at: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
  {
    id: 'notif-pay-002',
    title: 'Bakong KHQR Payment Settled ($384.50)',
    message: 'NBC Bakong KHQR instant payment verified for Order ORD-2026-105 (Kosal Vorn). Receipt INV-2026-005 generated.',
    type: 'payment',
    category: 'payment',
    priority: 'normal',
    is_read: false,
    link: '/admin/orders',
    metadata: { order_id: 'ORD-2026-105', invoice: 'INV-2026-005', amount: 384.5 },
    created_at: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
  },
  {
    id: 'notif-cust-003',
    title: 'New VIP Customer Inquiry',
    message: 'Somnang Reach (Diamond Tier) opened inquiry #TKT-8902 regarding Insta360 Luna Ultra dual-lens calibration.',
    type: 'customer',
    category: 'customer',
    priority: 'high',
    is_read: false,
    link: '/admin/customers',
    metadata: { ticket_id: 'TKT-8902', customer: 'Somnang Reach' },
    created_at: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
  },
  {
    id: 'notif-inv-004',
    title: 'Low Stock Alert: DJI-POCKET3-CREATOR',
    message: 'DJI Osmo Pocket 3 Creator Combo has only 4 units remaining (reorder target: 12 units).',
    type: 'inventory',
    category: 'inventory',
    priority: 'high',
    is_read: false,
    link: '/admin/inventory',
    metadata: { sku: 'DJI-POCKET3-CREATOR', stock: 4, reorder: 12 },
    created_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
  },
  {
    id: 'notif-sys-005',
    title: 'Insta360 Luna Ultra Launch Ready',
    message: 'Homepage configurator and inventory tracking active for Cosmic Black & Stellar White variants.',
    type: 'system',
    category: 'system',
    priority: 'normal',
    is_read: true,
    link: '/admin/products',
    metadata: { product: 'Insta360 Luna Ultra' },
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

// Helper to get cached items from localStorage
const getLocalCache = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_NOTIFICATIONS));
      return DEMO_NOTIFICATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEMO_NOTIFICATIONS;
  } catch {
    return DEMO_NOTIFICATIONS;
  }
};

const saveLocalCache = (items) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    const unread = items.filter((n) => !n.is_read).length;
    localStorage.setItem(UNREAD_COUNT_KEY, String(unread));
  } catch (err) {
    console.warn('Could not save notifications to local storage', err);
  }
};

export const notificationService = {
  /**
   * Subscribe to notification events ('new', 'read', 'read_all', 'clear')
   */
  subscribe(callback) {
    listeners.add(callback);
    return () => listeners.delete(callback);
  },

  unsubscribe(callback) {
    listeners.delete(callback);
  },

  /**
   * Fetch notifications list with optional filters
   */
  async getNotifications(params = {}) {
    try {
      const res = await api.get('/notifications/', { params });
      let data = res.data?.data;
      if (Array.isArray(data) && data.length > 0) {
        saveLocalCache(data);
        return data;
      }
      return getLocalCache();
    } catch (err) {
      console.warn('Failed to fetch notifications from backend, using local cache:', err);
      return getLocalCache();
    }
  },

  /**
   * Get total unread count for badge indicators
   */
  async getUnreadCount(userId = null) {
    try {
      const res = await api.get('/notifications/unread-count/', {
        params: userId ? { user_id: userId } : {},
      });
      const count = res.data?.data?.unread_count;
      if (typeof count === 'number') {
        localStorage.setItem(UNREAD_COUNT_KEY, String(count));
        return count;
      }
    } catch {
      // Fallback to cache count
    }
    const cache = getLocalCache();
    return cache.filter((n) => !n.is_read).length;
  },

  /**
   * Mark a single notification as read
   */
  async markAsRead(id) {
    // 1. Optimistically update local cache
    const cache = getLocalCache().map((n) =>
      n.id === id || n._id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n
    );
    saveLocalCache(cache);
    notifyListeners('read', { id });

    // 2. Sync with backend
    try {
      const res = await api.post(`/notifications/${id}/read/`);
      return res.data?.data || { id, is_read: true };
    } catch {
      try {
        const patchRes = await api.patch(`/notifications/${id}/`, { is_read: true });
        return patchRes.data?.data || { id, is_read: true };
      } catch (err) {
        console.warn('Backend markAsRead failed, cached state retained:', err);
        return { id, is_read: true };
      }
    }
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId = null) {
    // 1. Optimistically update local cache
    const nowIso = new Date().toISOString();
    const cache = getLocalCache().map((n) => ({ ...n, is_read: true, read_at: nowIso }));
    saveLocalCache(cache);
    notifyListeners('read_all', {});

    // 2. Sync with backend
    try {
      const res = await api.post('/notifications/mark-all-read/', { user_id: userId });
      return res.data?.data || { marked_count: cache.length };
    } catch (err) {
      console.warn('Backend markAllAsRead failed, cached state retained:', err);
      return { marked_count: cache.length };
    }
  },

  /**
   * Delete a single notification
   */
  async deleteNotification(id) {
    // Optimistic cache update
    const cache = getLocalCache().filter((n) => n.id !== id && n._id !== id);
    saveLocalCache(cache);
    notifyListeners('delete', { id });

    try {
      const res = await api.delete(`/notifications/${id}/`);
      return res.data?.data || { id };
    } catch (err) {
      console.warn('Backend delete notification failed:', err);
      return { id };
    }
  },

  /**
   * Clear all notifications (or only read ones)
   */
  async clearAll(onlyRead = false) {
    const current = getLocalCache();
    const updated = onlyRead ? current.filter((n) => !n.is_read) : [];
    saveLocalCache(updated);
    notifyListeners('clear', { onlyRead });

    try {
      const res = await api.delete('/notifications/clear-all/', {
        params: { only_read: onlyRead },
      });
      return res.data?.data || { deleted_count: current.length - updated.length };
    } catch (err) {
      console.warn('Backend clearAll failed:', err);
      return { deleted_count: current.length - updated.length };
    }
  },

  /**
   * Create a new notification
   */
  async createNotification(payload) {
    try {
      const res = await api.post('/notifications/', payload);
      const newNotif = res.data?.data;
      if (newNotif) {
        const cache = [newNotif, ...getLocalCache()];
        saveLocalCache(cache);
        notifyListeners('new', newNotif);
        return newNotif;
      }
    } catch (err) {
      console.warn('Backend create notification failed, creating local item:', err);
    }

    const localItem = {
      id: `local-${Date.now()}`,
      title: payload.title || 'Notification',
      message: payload.message || '',
      type: payload.type || payload.category || 'system',
      category: payload.category || payload.type || 'system',
      priority: payload.priority || 'normal',
      is_read: false,
      link: payload.link || '',
      metadata: payload.metadata || {},
      created_at: new Date().toISOString(),
    };
    const cache = [localItem, ...getLocalCache()];
    saveLocalCache(cache);
    notifyListeners('new', localItem);
    return localItem;
  },
};

export default notificationService;
