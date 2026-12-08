import api from './api';

/**
 * Restaurant settings (name, address, hours, delivery, notifications, bakong).
 * Syncs live with DRF GET/PUT /api/settings/restaurant/ (MongoDB `settings` collection)
 * with reactive pub/sub broadcast so every component updates immediately on save.
 */
const SETTINGS_KEY = 'nordhavn_settings';
const listeners = new Set();

export const DEFAULT_SETTINGS = {
  restaurantName: 'YEAK',
  tagline: 'Modern Khmer Fine Dining',
  address: '48 Sisowath Quay, Daun Penh, Phnom Penh, Cambodia',
  telephone: '+855 23 555 0148',
  email: 'table@yeak.example',
  openingHours: [
    { days: 'Tuesday - Thursday', hours: '17:30 - 22:30' },
    { days: 'Friday - Saturday', hours: '17:30 - 23:30' },
    { days: 'Sunday', hours: '12:00 - 21:00' },
    { days: 'Monday', hours: 'Closed' },
  ],
  delivery: {
    deliveryEnabled: true,
    pickupEnabled: true,
    deliveryFee: 10,
    freeDeliveryOver: 100,
    deliveryRadiusKm: 8,
    estimatedMinutes: 45,
  },
  notifications: {
    emailNewOrder: true,
    smsOrderReady: false,
    reservationAlerts: true,
  },
  bakong: {
    accountId: 'rayou_va@bkrt',
    merchantName: 'YEAK Dining',
    phoneNumber: '855968350317',
  },
  telegram: {
    enabled: false,
    botToken: '',
    chatId: '',
  },
};

const merge = (stored) => {
  const next = { ...DEFAULT_SETTINGS, ...stored };
  if (typeof next.restaurantName === 'string' && next.restaurantName.trim().toUpperCase() === 'NORDHAVN') {
    next.restaurantName = DEFAULT_SETTINGS.restaurantName;
  }
  if (typeof next.email === 'string' && next.email.toLowerCase().includes('nordhavn')) {
    next.email = DEFAULT_SETTINGS.email;
  }
  return {
    ...next,
    delivery: { ...DEFAULT_SETTINGS.delivery, ...(stored?.delivery || {}) },
    notifications: { ...DEFAULT_SETTINGS.notifications, ...(stored?.notifications || {}) },
    bakong: { ...DEFAULT_SETTINGS.bakong, ...(stored?.bakong || {}) },
    telegram: { ...DEFAULT_SETTINGS.telegram, ...(stored?.telegram || {}) },
    openingHours: Array.isArray(stored?.openingHours) && stored.openingHours.length
      ? stored.openingHours
      : DEFAULT_SETTINGS.openingHours,
  };
};

const notify = (saved) => {
  listeners.forEach((fn) => {
    try { fn(saved); } catch { /* ignore listener errors */ }
  });
};

export const settingsService = {
  getCachedSync: () => {
    try {
      return merge(JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null') || {});
    } catch {
      return merge({});
    }
  },

  subscribe: (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  getSettings: async () => {
    try {
      const res = await api.get('/settings/restaurant/');
      const live = res.data?.data || res.data;
      if (live && typeof live === 'object') {
        const merged = merge(live);
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged)); } catch { /* ignore */ }
        return merged;
      }
    } catch {
      // Fall back to local cache when API is unavailable
    }
    return settingsService.getCachedSync();
  },

  saveSettings: async (settings) => {
    const merged = merge(settings);
    let finalSettings = merged;
    try {
      const res = await api.put('/settings/restaurant/', merged);
      finalSettings = merge(res.data?.data || res.data || merged);
    } catch {
      // Offline fallback keeps merged settings
    }
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(finalSettings));
    } catch {
      // Ignore storage errors
    }
    notify(finalSettings);
    return finalSettings;
  },

  resetSettings: async () => settingsService.saveSettings(DEFAULT_SETTINGS),

  getLoyaltyProfile: async (email) => {
    if (!email) return { points: 0, lifetime_points: 0, tier: 'Member', redeemable_usd: 0 };
    try {
      const res = await api.get('/settings/loyalty/', { params: { email } });
      return res.data?.data || { points: 0, lifetime_points: 0, tier: 'Member', redeemable_usd: 0 };
    } catch {
      return { points: 0, lifetime_points: 0, tier: 'Member', redeemable_usd: 0 };
    }
  },

  getAuditLogs: async (limit = 80) => {
    try {
      const res = await api.get('/settings/audit-logs/', { params: { limit } });
      return Array.isArray(res.data?.data) ? res.data.data : [];
    } catch {
      return [];
    }
  },

  sendTelegramTest: async (botToken = '', chatId = '') => {
    const res = await api.post('/settings/telegram-test/', { botToken, chatId });
    return res.data;
  },

  sendTelegramSummary: async () => {
    const res = await api.post('/settings/telegram-summary/', {});
    return res.data;
  },
};
