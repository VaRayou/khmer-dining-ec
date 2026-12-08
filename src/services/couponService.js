import api from './api';

const FALLBACK_COUPONS = [
  {
    id: 'yeak-15',
    code: 'YEAK15',
    description: '15% off YEAK Tasting & Dining Orders',
    discount_type: 'percentage',
    discount_value: 15,
    min_order_amount: 10,
    max_discount: 50,
    usage_limit: 500,
    used_count: 0,
    is_active: true,
  },
  {
    id: 'khmer-10',
    code: 'KHMER10',
    description: '$10 off orders over $40',
    discount_type: 'fixed',
    discount_value: 10,
    min_order_amount: 40,
    max_discount: 10,
    usage_limit: 250,
    used_count: 0,
    is_active: true,
  },
];

export const couponService = {
  async listCoupons() {
    try {
      const res = await api.get('/coupons/');
      return Array.isArray(res.data?.data) ? res.data.data : FALLBACK_COUPONS;
    } catch {
      return FALLBACK_COUPONS;
    }
  },

  async createCoupon(payload) {
    try {
      const res = await api.post('/coupons/', payload);
      if (res.data?.success === false) {
        throw new Error(res.data?.message || 'Failed to create voucher');
      }
      return res.data?.data || res.data;
    } catch (err) {
      throw new Error(err?.response?.data?.message || err?.message || 'Failed to create voucher', { cause: err });
    }
  },

  async updateCoupon(id, payload) {
    try {
      const res = await api.patch(`/coupons/${id}/`, payload);
      if (res.data?.success === false) {
        throw new Error(res.data?.message || 'Failed to update voucher');
      }
      return res.data?.data || res.data;
    } catch (err) {
      throw new Error(err?.response?.data?.message || err?.message || 'Failed to update voucher', { cause: err });
    }
  },

  async deleteCoupon(id) {
    await api.delete(`/coupons/${id}/`);
    return true;
  },

  async validateCoupon(code, orderAmount) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { valid: false, message: 'Please enter a voucher code.' };
    try {
      const res = await api.post('/coupons/validate/', { code: clean, order_amount: Number(orderAmount || 0) });
      if (res.data?.success === false) {
        return { valid: false, message: res.data?.message || 'Invalid or expired voucher code.' };
      }
      return { valid: true, data: res.data?.data };
    } catch (err) {
      if (err?.response?.data?.message) {
        return { valid: false, message: err.response.data.message };
      }
      const local = FALLBACK_COUPONS.find((c) => c.code === clean && c.is_active);
      if (!local) return { valid: false, message: 'Invalid or expired voucher code.' };
      if (orderAmount < local.min_order_amount) {
        return { valid: false, message: `Minimum order is $${local.min_order_amount.toFixed(2)}` };
      }
      const discount = local.discount_type === 'percentage'
        ? Math.min((orderAmount * local.discount_value) / 100, local.max_discount || 999)
        : Math.min(local.discount_value, orderAmount);
      return {
        valid: true,
        data: {
          code: local.code,
          discount_type: local.discount_type,
          discount_value: local.discount_value,
          discount_amount: Number(discount.toFixed(2)),
          final_amount: Number(Math.max(0, orderAmount - discount).toFixed(2)),
        },
      };
    }
  },
};
