import api from './api.js';

const USERS_CACHE_KEY = 'mongo_users_cache';

/**
 * Normalizes MongoDB user document schema into frontend user model.
 */
export const mapMongoUser = (u, idx = 0) => {
  if (!u) return null;
  const id = u.id || u._id || (idx + 1);
  const name = u.name || u.full_name || 'User';
  const username = u.username || (u.email ? u.email.split('@')[0] : '');

  let address = u.address || '';
  if (!address && Array.isArray(u.addresses) && u.addresses[0]) {
    address = `${u.addresses[0].street || ''}, ${u.addresses[0].city || ''}`.trim();
  }

  return {
    id,
    _id: id,
    name,
    username,
    email: u.email || '',
    role: (u.role || 'customer').toLowerCase(),
    phone: u.phone || '',
    address,
    city: u.city || 'Phnom Penh',
    country: u.country || 'Cambodia',
    status: u.status || (u.is_active ? 'Active' : 'Inactive'),
    avatar: u.avatar || '/user/images/blog/man-four.jpg',
    createdAt: String(u.created_at || u.createdAt || '').substring(0, 10) || 'Recently',
  };
};

export const INITIAL_MONGO_USERS = [
  mapMongoUser({
    id: '1',
    _id: '673708e1a53a2901b0f40001',
    full_name: 'Rithea Eab (Administrator)',
    email: 'admin@example.com',
    role: 'admin',
    phone: '+85512000001',
    status: 'Active',
    created_at: '2026-11-01'
  }),
  mapMongoUser({
    id: '2',
    _id: '673708e1a53a2901b0f40002',
    full_name: 'Piseth Chea',
    email: 'piseth@example.com',
    role: 'customer',
    phone: '+85512345678',
    status: 'Active',
    created_at: '2026-11-02'
  }),
  mapMongoUser({
    id: '3',
    _id: '673708e1a53a2901b0f40003',
    full_name: 'Demo Customer',
    email: 'user@example.com',
    role: 'customer',
    phone: '+85512999888',
    status: 'Active',
    created_at: '2026-11-03'
  }),
  mapMongoUser({
    id: '4',
    _id: '673708e1a53a2901b0f40004',
    full_name: 'Sophea Rin',
    email: 'sophea.rin@example.com',
    role: 'customer',
    phone: '+85598765432',
    status: 'Active',
    created_at: '2026-11-04'
  }),
  mapMongoUser({
    id: '5',
    _id: '673708e1a53a2901b0f40005',
    full_name: 'Dara Som (Store Operations)',
    email: 'staff@example.com',
    role: 'staff',
    phone: '+85511223344',
    status: 'Active',
    created_at: '2026-11-05'
  })
];

export const userService = {
  /**
   * Fetches users directly from MongoDB collection via backend DRF API.
   */
  getUsers: async (params = {}) => {
    try {
      const res = await api.get('/users/', { params });
      const rawList = Array.isArray(res.data)
        ? res.data
        : (Array.isArray(res.data?.data)
          ? res.data.data
          : (Array.isArray(res.data?.results) ? res.data.results : null));

      if (rawList && rawList.length > 0) {
        const mapped = rawList.map((u, idx) => mapMongoUser(u, idx)).filter(Boolean);
        try {
          localStorage.setItem(USERS_CACHE_KEY, JSON.stringify(mapped));
        } catch {
          // Ignore cache write error
        }
        return mapped;
      }
    } catch (err) {
      console.warn('MongoDB /api/users/ request error:', err?.message || err);
    }

    const cached = localStorage.getItem(USERS_CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // Ignore cache read error
      }
    }
    return INITIAL_MONGO_USERS;
  },

  /**
   * Fetches single user document by ID from MongoDB.
   */
  getUserById: async (id) => {
    try {
      const res = await api.get(`/users/${id}/`);
      if (res.data && res.data.success && res.data.data) {
        return mapMongoUser(res.data.data);
      }
    } catch (err) {
      console.warn(`MongoDB /api/users/${id}/ request:`, err.message);
    }
    const cached = localStorage.getItem(USERS_CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        const found = parsed.find((u) => String(u.id) === String(id) || String(u._id) === String(id));
        if (found) return found;
      } catch {
        // Ignore cache read error
      }
    }
    return null;
  },

  /**
   * Creates a user document in MongoDB.
   */
  createUser: async (userData) => {
    const res = await api.post('/users/', userData);
    if (res.data && res.data.success && res.data.data) {
      return mapMongoUser(res.data.data);
    }
    return res.data;
  },

  /**
   * Updates an existing user document in MongoDB.
   */
  updateUser: async (id, updatedFields) => {
    const res = await api.put(`/users/${id}/`, updatedFields);
    if (res.data && res.data.success && res.data.data) {
      return mapMongoUser(res.data.data);
    }
    return res.data;
  },

  /**
   * Deletes a user document from MongoDB.
   */
  deleteUser: async (id) => {
    const res = await api.delete(`/users/${id}/`);
    return res.data?.success ?? true;
  },
};
