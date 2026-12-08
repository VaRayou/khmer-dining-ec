import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { settingsService, DEFAULT_SETTINGS } from '../../services/settingsService';
import { couponService } from '../../services/couponService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

function Settings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(() => settingsService.getCachedSync() || DEFAULT_SETTINGS);
  const [securitySettings, setSecuritySettings] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [tgTesting, setTgTesting] = useState(false);

  // Dining Vouchers / Promo Codes state
  const [coupons, setCoupons] = useState([]);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discount_type: 'percentage',
    discount_value: '15',
    min_order_amount: '10',
    description: '',
  });
  const [couponBusy, setCouponBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    settingsService.getSettings().then((s) => { if (alive && s) setSettings(s); });
    couponService.listCoupons().then((list) => { if (alive) setCoupons(list); });
    const unsub = settingsService.subscribe((s) => { if (alive && s) setSettings(s); });
    return () => { alive = false; unsub(); };
  }, []);

  const showToast = (text, type = 'success') => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleField = (e) => {
    const { name, value } = e.target;
    setSettings((prev) => ({ ...prev, [name]: value }));
  };

  const handleDelivery = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings((prev) => ({
      ...prev,
      delivery: {
        ...prev.delivery,
        [name]: type === 'checkbox' ? checked : Math.max(0, Number(value) || 0),
      },
    }));
  };

  const handleBakong = (e) => {
    const { name, value } = e.target;
    setSettings((prev) => ({
      ...prev,
      bakong: {
        ...(prev.bakong || DEFAULT_SETTINGS.bakong),
        [name]: value,
      },
    }));
  };

  const handleTelegram = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings((prev) => ({
      ...prev,
      telegram: {
        ...(prev.telegram || DEFAULT_SETTINGS.telegram),
        [name]: type === 'checkbox' ? checked : value,
      },
    }));
  };

  const handleTestTelegram = async () => {
    setTgTesting(true);
    try {
      const json = await settingsService.sendTelegramTest(
        settings.telegram?.botToken || '',
        settings.telegram?.chatId || ''
      );
      if (json?.success) {
        showToast(json.message || 'Telegram test alert sent!');
      } else {
        showToast(json?.message || 'Telegram test failed. Check Bot Token and Chat ID.', 'danger');
      }
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not reach backend Telegram test endpoint.', 'danger');
    } finally {
      setTgTesting(false);
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) {
      showToast('Please enter a voucher code (e.g. YEAK20).', 'danger');
      return;
    }
    setCouponBusy(true);
    try {
      await couponService.createCoupon({
        code: newCoupon.code.trim().toUpperCase(),
        discount_type: newCoupon.discount_type,
        discount_value: Number(newCoupon.discount_value) || 10,
        min_order_amount: Number(newCoupon.min_order_amount) || 0,
        description: newCoupon.description.trim() || `${newCoupon.discount_value}${newCoupon.discount_type === 'percentage' ? '%' : ' USD'} off`,
      });
      setNewCoupon({ code: '', discount_type: 'percentage', discount_value: '15', min_order_amount: '10', description: '' });
      setCoupons(await couponService.listCoupons());
      showToast('Dining voucher created and live at checkout!');
    } catch (err) {
      showToast(err.message || 'Failed to create voucher.', 'danger');
    } finally {
      setCouponBusy(false);
    }
  };

  const handleToggleCoupon = async (c) => {
    try {
      await couponService.updateCoupon(c.id || c._id, { is_active: !c.is_active });
      setCoupons(await couponService.listCoupons());
      showToast(`Voucher ${c.code} ${c.is_active ? 'paused' : 'activated'}.`);
    } catch {
      showToast('Could not update voucher status.', 'danger');
    }
  };

  const handleDeleteCoupon = async (c) => {
    try {
      await couponService.deleteCoupon(c.id || c._id);
      setCoupons(await couponService.listCoupons());
      showToast(`Voucher ${c.code} removed.`);
    } catch {
      showToast('Could not delete voucher.', 'danger');
    }
  };

  const handleNotification = (e) => {
    const { name, checked } = e.target;
    setSettings((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, [name]: checked },
    }));
  };

  const handleHourChange = (idx, field, value) => {
    setSettings((prev) => {
      const next = prev.openingHours.map((h, i) => (i === idx ? { ...h, [field]: value } : h));
      return { ...prev, openingHours: next };
    });
  };

  const handleAddHourRow = () => {
    setSettings((prev) => ({
      ...prev,
      openingHours: [...prev.openingHours, { days: 'Special Service', hours: '18:00 - 22:00' }],
    }));
  };

  const handleRemoveHourRow = (idx) => {
    setSettings((prev) => {
      if (prev.openingHours.length <= 1) return prev;
      return {
        ...prev,
        openingHours: prev.openingHours.filter((_, i) => i !== idx),
      };
    });
  };

  const handleSaveSettings = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!settings.delivery.deliveryEnabled && !settings.delivery.pickupEnabled) {
      showToast('At least one fulfilment method (Delivery or Pickup) must remain enabled.', 'danger');
      return;
    }
    setLoading(true);
    try {
      const saved = await settingsService.saveSettings(settings);
      setSettings(saved);
      showToast('Restaurant settings saved to MongoDB and applied live across the storefront!');
    } catch {
      showToast('Failed to save restaurant settings.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleResetDefaults = async () => {
    setLoading(true);
    try {
      const reset = await settingsService.resetSettings();
      setSettings(reset);
      showToast('Settings restored to YEAK defaults.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSecurity = async (e) => {
    e.preventDefault();
    if (!securitySettings.currentPassword || !securitySettings.newPassword) {
      showToast('Please fill in both your current password and new password.', 'danger');
      return;
    }
    if (securitySettings.newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'danger');
      return;
    }
    if (securitySettings.newPassword !== securitySettings.confirmPassword) {
      showToast('New passwords do not match.', 'danger');
      return;
    }
    setPwdLoading(true);
    try {
      const res = await authService.changePassword(
        securitySettings.currentPassword,
        securitySettings.newPassword
      );
      if (res.success) {
        setSecuritySettings({ currentPassword: '', newPassword: '', confirmPassword: '' });
        showToast(res.message || 'Administrator password updated successfully!');
      } else {
        showToast(res.message || 'Could not update password.', 'danger');
      }
    } finally {
      setPwdLoading(false);
    }
  };

  return (
    <div className="admin-page-content space-y-6">
      {/* Executive Hospitality Configuration Banner */}
      <section className="nh-admin-banner !block !p-0 overflow-hidden">
        <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-[0.16em]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live MongoDB Sync
              </span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">
                Hospitality Configuration
              </span>
            </div>
            <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1E9', fontStyle: 'normal' }}>
              {settings.restaurantName} <em style={{ color: '#D4B57C' }}>Dining &amp; Checkout Settings</em>
            </h1>
            <p className="max-w-xl">
              Updates sync directly to MongoDB and apply live across the storefront, cart delivery fees, NBC Bakong KHQR, and host alerts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetDefaults}
              disabled={loading}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[#F5F1E9] text-xs font-bold uppercase tracking-wider transition cursor-pointer"
            >
              Reset Defaults
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={loading}
              className="px-5 py-2.5 rounded-full bg-[#B69A70] hover:bg-[#D4B57C] text-[#141312] text-xs font-bold uppercase tracking-wider transition border-0 cursor-pointer shadow-sm"
            >
              {loading ? 'Saving…' : 'Save All Changes'}
            </button>
          </div>
        </div>
        <div className="px-6 sm:px-7 py-3 bg-black/25 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Delivery Fee</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">
              ${Number(settings.delivery?.deliveryFee ?? 0).toFixed(2)} <span className="text-[11px] font-normal text-stone-400">free over ${Number(settings.delivery?.freeDeliveryOver ?? 0)}</span>
            </span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Fulfilment Modes</span>
            <span className="text-sm font-bold text-emerald-300">
              {[settings.delivery?.deliveryEnabled && 'Delivery', settings.delivery?.pickupEnabled && 'Pickup'].filter(Boolean).join(' · ') || 'None'}
            </span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Bakong KHQR</span>
            <span className="text-sm font-bold text-[#D4B57C] font-mono truncate block">
              {settings.bakong?.accountId || 'rayou_va@bkrt'}
            </span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Signed In As</span>
            <span className="text-sm font-bold text-[#F5F1E9] truncate block">
              {user?.name || 'Administrator'}
            </span>
          </div>
        </div>
      </section>

      {feedback && (
        <div className={`alert alert-${feedback.type}`}>
          <i className={`fa ${feedback.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`} /> {feedback.text}
        </div>
      )}

      <div className="row">
        {/* Left: Restaurant Identity, Hours, Delivery & Bakong */}
        <div className="col-md-7 space-y-6">
          <div className="admin-content-card">
            <h3>Restaurant Identity &amp; Contact</h3>
            <p className="text-muted" style={{ marginBottom: 20 }}>
              Manage {settings.restaurantName} brand name, dining room address, telephone, email, and service hours.
            </p>

            <form onSubmit={handleSaveSettings}>
              <div className="row">
                <div className="col-sm-6">
                  <Input
                    label="Restaurant Name"
                    name="restaurantName"
                    value={settings.restaurantName}
                    onChange={handleField}
                    icon="fa-utensils"
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <Input
                    label="Tagline"
                    name="tagline"
                    value={settings.tagline}
                    onChange={handleField}
                    icon="fa-tag"
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-sm-6">
                  <Input
                    label="Contact Telephone"
                    name="telephone"
                    value={settings.telephone}
                    onChange={handleField}
                    icon="fa-phone"
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <Input
                    label="Dining Room Email"
                    name="email"
                    type="email"
                    value={settings.email}
                    onChange={handleField}
                    icon="fa-envelope"
                    required
                  />
                </div>
              </div>

              <Input
                label="Restaurant Address"
                name="address"
                value={settings.address}
                onChange={handleField}
                icon="fa-map-marker-alt"
                required
              />

              <hr />
              <div className="flex items-center justify-between mb-3">
                <h4 className="m-0">Opening Hours</h4>
                <button
                  type="button"
                  onClick={handleAddHourRow}
                  className="text-xs font-semibold text-[#8B7352] hover:text-[#141312] px-3 py-1 rounded border border-[#8B7352]/30"
                >
                  + Add Schedule Row
                </button>
              </div>
              <div className="space-y-2" style={{ marginBottom: 18 }}>
                {settings.openingHours.map((slot, idx) => (
                  <div key={idx} className="flex items-center gap-2" style={{ marginBottom: 8 }}>
                    <input
                      className="form-control flex-1"
                      value={slot.days}
                      onChange={(e) => handleHourChange(idx, 'days', e.target.value)}
                      placeholder="Days (e.g. Tuesday - Thursday)"
                      aria-label={`Days ${idx + 1}`}
                    />
                    <input
                      className="form-control flex-1"
                      value={slot.hours}
                      onChange={(e) => handleHourChange(idx, 'hours', e.target.value)}
                      placeholder="Hours (e.g. 17:30 - 22:30)"
                      aria-label={`Hours ${idx + 1}`}
                    />
                    {settings.openingHours.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveHourRow(idx)}
                        className="px-2.5 py-2 text-xs text-red-600 hover:bg-red-50 rounded border border-red-200"
                        title="Remove row"
                      >
                        <i className="fa fa-trash" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <hr />
              <h4 style={{ marginBottom: 14 }}>Delivery &amp; Pickup Rules (Live Cart &amp; Checkout)</h4>
              <div className="flex flex-wrap gap-6 mb-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    name="deliveryEnabled"
                    checked={settings.delivery.deliveryEnabled}
                    onChange={handleDelivery}
                  />
                  Enable Delivery
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    name="pickupEnabled"
                    checked={settings.delivery.pickupEnabled}
                    onChange={handleDelivery}
                  />
                  Enable Restaurant Pickup
                </label>
              </div>
              <div className="row">
                <div className="col-sm-3">
                  <Input
                    label="Delivery Fee ($)"
                    name="deliveryFee"
                    type="number"
                    value={settings.delivery.deliveryFee}
                    onChange={handleDelivery}
                  />
                </div>
                <div className="col-sm-3">
                  <Input
                    label="Free Over ($)"
                    name="freeDeliveryOver"
                    type="number"
                    value={settings.delivery.freeDeliveryOver}
                    onChange={handleDelivery}
                  />
                </div>
                <div className="col-sm-3">
                  <Input
                    label="Radius (km)"
                    name="deliveryRadiusKm"
                    type="number"
                    value={settings.delivery.deliveryRadiusKm}
                    onChange={handleDelivery}
                  />
                </div>
                <div className="col-sm-3">
                  <Input
                    label="Est. Time (min)"
                    name="estimatedMinutes"
                    type="number"
                    value={settings.delivery.estimatedMinutes}
                    onChange={handleDelivery}
                  />
                </div>
              </div>

              <hr />
              <h4 style={{ marginBottom: 14 }}>NBC Bakong KHQR Receiving Account</h4>
              <div className="row">
                <div className="col-sm-4">
                  <Input
                    label="Bakong Account ID"
                    name="accountId"
                    value={settings.bakong?.accountId || ''}
                    onChange={handleBakong}
                    icon="fa-qrcode"
                  />
                </div>
                <div className="col-sm-4">
                  <Input
                    label="Merchant Display Name"
                    name="merchantName"
                    value={settings.bakong?.merchantName || ''}
                    onChange={handleBakong}
                    icon="fa-store"
                  />
                </div>
                <div className="col-sm-4">
                  <Input
                    label="Account Phone"
                    name="phoneNumber"
                    value={settings.bakong?.phoneNumber || ''}
                    onChange={handleBakong}
                    icon="fa-mobile-alt"
                  />
                </div>
              </div>

              <div className="mt-4">
                <Button type="submit" variant="primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Restaurant Settings'}
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Right: Notifications & Admin Security */}
        <div className="col-md-5 space-y-6">
          <div className="admin-content-card">
            <h3>Notification &amp; Alert Preferences</h3>
            <p className="text-muted" style={{ marginBottom: 16 }}>
              Control live alerts displayed in the top-right Admin Notification Bell.
            </p>
            <div className="space-y-3">
              <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  name="emailNewOrder"
                  checked={settings.notifications.emailNewOrder}
                  onChange={handleNotification}
                />
                Alert kitchen desk on new takeaway or delivery orders
              </label>
              <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  name="smsOrderReady"
                  checked={settings.notifications.smsOrderReady}
                  onChange={handleNotification}
                />
                Notify guests when order status moves to Ready for Pickup
              </label>
              <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  name="reservationAlerts"
                  checked={settings.notifications.reservationAlerts}
                  onChange={handleNotification}
                />
                Alert host desk on new table reservations
              </label>
            </div>
            <div className="mt-4">
              <Button variant="primary" onClick={handleSaveSettings} disabled={loading}>
                {loading ? 'Saving...' : 'Save Alert Preferences'}
              </Button>
            </div>
          </div>

          {/* Telegram Instant Kitchen & Host Alerts */}
          <div className="admin-content-card">
            <h3>Telegram Kitchen &amp; Host Bot</h3>
            <p className="text-muted" style={{ marginBottom: 14 }}>
              Push instant HTML tickets to your restaurant&apos;s Telegram group when a new order or reservation arrives.
            </p>
            <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer mb-3">
              <input
                type="checkbox"
                name="enabled"
                checked={Boolean(settings.telegram?.enabled)}
                onChange={handleTelegram}
              />
              Enable instant Telegram kitchen &amp; reservation alerts
            </label>
            <Input
              label="Telegram Bot Token"
              name="botToken"
              value={settings.telegram?.botToken || ''}
              onChange={handleTelegram}
              placeholder="123456:ABC-DEF..."
              icon="fa-robot"
            />
            <Input
              label="Kitchen / Host Chat ID"
              name="chatId"
              value={settings.telegram?.chatId || ''}
              onChange={handleTelegram}
              placeholder="-1001234567890"
              icon="fa-paper-plane"
            />
            <div className="flex flex-wrap gap-2 mt-3">
              <Button variant="primary" onClick={handleSaveSettings} disabled={loading}>
                Save Bot Config
              </Button>
              <button
                type="button"
                onClick={handleTestTelegram}
                disabled={tgTesting}
                className="nh-admin-action nh-admin-action--ghost"
                style={{ height: 38, padding: '0 16px' }}
              >
                <i className="fas fa-paper-plane text-xs" /> {tgTesting ? 'Sending…' : 'Send Test Alert'}
              </button>
            </div>
          </div>

          {/* Dining Vouchers & Promo Codes */}
          <div className="admin-content-card">
            <h3>Dining Vouchers &amp; Promo Codes</h3>
            <p className="text-muted" style={{ marginBottom: 14 }}>
              Manage live checkout voucher codes persisted in MongoDB (e.g. <code>YEAK15</code>, <code>KHMER10</code>).
            </p>
            <form onSubmit={handleCreateCoupon} className="space-y-3 mb-4">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Code (e.g. YEAK20)"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                />
                <select
                  className="form-control"
                  value={newCoupon.discount_type}
                  onChange={(e) => setNewCoupon((p) => ({ ...p, discount_type: e.target.value }))}
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed USD ($)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  step="0.5"
                  className="form-control"
                  placeholder="Value (15)"
                  value={newCoupon.discount_value}
                  onChange={(e) => setNewCoupon((p) => ({ ...p, discount_value: e.target.value }))}
                />
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  placeholder="Min Order ($)"
                  value={newCoupon.min_order_amount}
                  onChange={(e) => setNewCoupon((p) => ({ ...p, min_order_amount: e.target.value }))}
                />
              </div>
              <Button type="submit" variant="primary" disabled={couponBusy}>
                {couponBusy ? 'Creating…' : '+ Add Voucher'}
              </Button>
            </form>

            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.id || c._id || c.code}
                  className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E0D3] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-[#151513]">{c.code}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}>
                        {c.is_active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-500">
                      {c.discount_type === 'percentage' ? `${c.discount_value}% off` : `$${c.discount_value} off`} · Min ${c.min_order_amount || 0}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleCoupon(c)}
                      className="nh-admin-action nh-admin-action--ghost"
                      style={{ height: 28, padding: '0 10px', fontSize: 11 }}
                    >
                      {c.is_active ? 'Pause' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c)}
                      className="nh-admin-action bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white"
                      style={{ height: 28, padding: '0 9px', fontSize: 11 }}
                      title="Delete voucher"
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="admin-content-card">
            <h3>Administrator Security</h3>
            <p className="text-muted" style={{ marginBottom: 16 }}>
              Signed in as <strong>{user?.name || 'Admin'}</strong> ({user?.email || 'admin@example.com'}). Updates your hashed password in MongoDB.
            </p>
            <form onSubmit={handleSaveSecurity}>
              <Input
                label="Current Password"
                name="currentPassword"
                type="password"
                value={securitySettings.currentPassword}
                onChange={(e) => setSecuritySettings((p) => ({ ...p, currentPassword: e.target.value }))}
              />
              <Input
                label="New Password (min 6 chars)"
                name="newPassword"
                type="password"
                value={securitySettings.newPassword}
                onChange={(e) => setSecuritySettings((p) => ({ ...p, newPassword: e.target.value }))}
              />
              <Input
                label="Confirm New Password"
                name="confirmPassword"
                type="password"
                value={securitySettings.confirmPassword}
                onChange={(e) => setSecuritySettings((p) => ({ ...p, confirmPassword: e.target.value }))}
              />
              <Button type="submit" variant="primary" disabled={pwdLoading}>
                {pwdLoading ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Settings;
