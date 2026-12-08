import api from './api';

/**
 * Bakong KHQR payment service backed by Django DRF (/api/payments/*).
 */
export const paymentService = {
  generateKhqr: async ({ orderId, amount, currency = 'USD' }) => {
    const res = await api.post('/payments/khqr/generate/', {
      order_id: orderId,
      amount: Number(amount),
      currency: currency.toUpperCase(),
    });
    return res.data?.data || res.data;
  },

  checkKhqrStatus: async (md5) => {
    if (!md5) return { status: 'UNPAID' };
    const res = await api.get(`/payments/verify/${encodeURIComponent(md5)}/`);
    return res.data?.data || res.data || { status: 'UNPAID' };
  },

  verifyKhqr: async ({ orderId, md5 }) => {
    const res = await api.post('/payments/khqr/verify/', {
      order_id: orderId,
      md5,
    });
    return res.data?.data || res.data;
  },
};
