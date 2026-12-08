import api from './api.js';

const RESERVATIONS_KEY = 'nordhavn_reservations';

export const RESERVATION_STATUSES = [
  'Requested',
  'Confirmed',
  'Seated',
  'Completed',
  'Cancelled',
];

const INITIAL_RESERVATIONS = [
  {
    id: 'RSV-104201',
    name: 'Sovannary Meas',
    email: 'sovannary@example.com',
    phone: '+855 12 889 412',
    date: '2026-12-08',
    time: '19:00',
    guests: 4,
    experience: 'pairing',
    notes: 'Anniversary dinner — window seat if available.',
    status: 'Confirmed',
    createdAt: '2026-12-05T09:15:00.000Z',
  },
  {
    id: 'RSV-104202',
    name: 'Rithy Phan',
    email: 'rithy.phan@example.com',
    phone: '+855 17 504 221',
    date: '2026-12-08',
    time: '19:30',
    guests: 2,
    experience: 'tasting',
    notes: 'No peanuts for one guest.',
    status: 'Requested',
    createdAt: '2026-12-06T03:40:00.000Z',
  },
  {
    id: 'RSV-104203',
    name: 'Claire Laurent',
    email: 'claire.laurent@example.com',
    phone: '+855 89 310 905',
    date: '2026-12-09',
    time: '20:00',
    guests: 6,
    experience: 'alacarte',
    notes: 'Business dinner.',
    status: 'Seated',
    createdAt: '2026-12-04T14:20:00.000Z',
  },
];

const readLocal = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(RESERVATIONS_KEY) || 'null');
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Ignore storage errors
  }
  return INITIAL_RESERVATIONS;
};

const writeLocal = (list) => {
  try {
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
};

export const reservationService = {
  getReservations: async () => {
    try {
      const res = await api.get('/reservations/');
      const list = Array.isArray(res.data?.data) ? res.data.data : (Array.isArray(res.data) ? res.data : null);
      if (list) {
        writeLocal(list);
        return list;
      }
    } catch {
      // Offline fallback
    }
    return readLocal();
  },

  /**
   * Creates a table reservation. Tries the DRF endpoint first, then falls back
   * to the local demo store (same pattern as the other services).
   */
  createReservation: async (data) => {
    try {
      const res = await api.post('/reservations/', data);
      if (res.data && res.data.success && res.data.data) return res.data.data;
    } catch {
      // Offline fallback
    }
    const record = {
      id: `RSV-${String(Date.now()).slice(-6)}`,
      status: 'Requested',
      createdAt: new Date().toISOString(),
      ...data,
    };
    writeLocal([record, ...readLocal()]);
    return record;
  },

  updateReservationStatus: async (id, status) => {
    try {
      const res = await api.patch(`/reservations/${id}/`, { status });
      if (res.data && res.data.success && res.data.data) return res.data.data;
    } catch {
      // Offline fallback
    }
    const list = readLocal();
    let updated = null;
    const next = list.map((r) => {
      if (String(r.id) === String(id)) {
        updated = { ...r, status };
        return updated;
      }
      return r;
    });
    writeLocal(next);
    return updated;
  },

  deleteReservation: async (id) => {
    try {
      await api.delete(`/reservations/${id}/`);
    } catch {
      // Offline fallback
    }
    writeLocal(readLocal().filter((r) => String(r.id) !== String(id)));
    return true;
  },
};
