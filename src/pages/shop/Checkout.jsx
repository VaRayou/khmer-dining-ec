import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Lock, QrCode, CreditCard, Banknote, Truck, Store, Tag, X, Award, ArrowLeft, ShieldCheck, Clock, MapPin, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { orderService } from '../../services/orderService';
import { couponService } from '../../services/couponService';
import { settingsService } from '../../services/settingsService';
import BakongKhqrModal from '../../components/shop/BakongKhqrModal';

const buildFallbackOrderNumber = () => `ORD-${String(Date.now()).slice(-6)}`;

const PAYMENT_OPTIONS = [
  { id: 'BAKONG_KHQR', label: 'Bakong KHQR', icon: QrCode, title: 'NBC Bakong KHQR', sub: 'Instant QR · ABA, ACLEDA, Wing & all Bakong banks', badge: 'Instant' },
  { id: 'CREDIT_CARD', label: 'Credit Card', icon: CreditCard, title: 'Credit / Debit Card', sub: 'Visa, Mastercard & UnionPay' },
  { id: 'COD', label: 'Cash on Delivery', icon: Banknote, title: 'Pay on Delivery or Collection', sub: 'Cash (USD / KHR) or KHQR at the door / counter' },
];

function Checkout() {
  const { user } = useAuth();
  const { cart, clearCart, shippingFee, restaurantSettings, kitchenNote, includeCutlery } = useCart();
  const { isKhmer, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const discountPercent = Number(location.state?.discountPercent) || 0;
  const passedCoupon = location.state?.appliedCoupon || null;

  const [couponInput, setCouponInput] = useState(() => passedCoupon?.code || '');
  const [appliedCoupon, setAppliedCoupon] = useState(() => passedCoupon);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [loyalty, setLoyalty] = useState({ points: 0, tier: 'Member', redeemable_usd: 0 });
  const [useLoyaltyPoints, setUseLoyaltyPoints] = useState(false);

  useEffect(() => {
    const email = user?.email;
    if (!email) return undefined;
    let alive = true;
    settingsService.getLoyaltyProfile(email).then((data) => {
      if (alive && data) setLoyalty(data);
    });
    return () => { alive = false; };
  }, [user?.email]);

  const [formData, setFormData] = useState(() => {
    const parts = [];
    if (kitchenNote) parts.push(kitchenNote);
    parts.push(includeCutlery ? 'Include cutlery & napkins' : 'No disposable cutlery needed');
    return {
      recipient_name: user?.name || '',
      recipient_email: user?.email || '',
      recipient_phone: user?.phone || '',
      district: 'Daun Penh',
      street_address: user?.address || '',
      city: 'Phnom Penh',
      notes: parts.join(' · '),
    };
  });
  const [fulfilment, setFulfilment] = useState('delivery');
  const [paymentMethod, setPaymentMethod] = useState('BAKONG_KHQR');
  const [khqrOpen, setKhqrOpen] = useState(false);
  const [khqrRef, setKhqrRef] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const deliveryCfg = restaurantSettings?.delivery || {};
  const canDeliver = deliveryCfg.deliveryEnabled !== false;
  const canPickup = deliveryCfg.pickupEnabled !== false;
  const estMins = Number(deliveryCfg.estimatedMinutes) || 45;
  const effectiveFulfilment = (!canDeliver && canPickup) ? 'pickup' : (!canPickup && canDeliver) ? 'delivery' : fulfilment;
  const isDelivery = effectiveFulfilment === 'delivery';
  const subtotal = cart.reduce((sum, item) => sum + (Number(item.product.price) || 0) * item.quantity, 0);
  const baseDiscount = Number(((subtotal * discountPercent) / 100).toFixed(2));
  const couponDiscount = appliedCoupon ? Number(appliedCoupon.discount_amount || 0) : 0;
  const maxRedeemPts = Math.floor(Math.min(loyalty.points || 0, Math.max(0, subtotal - baseDiscount - couponDiscount) * 100) / 100) * 100;
  const loyaltyPointsToRedeem = useLoyaltyPoints ? maxRedeemPts : 0;
  const loyaltyDiscount = Number((loyaltyPointsToRedeem / 100).toFixed(2));
  const discountAmount = Number(Math.min(subtotal, baseDiscount + couponDiscount + loyaltyDiscount).toFixed(2));
  const deliveryFee = isDelivery ? shippingFee : 0;
  const grandTotal = Number(Math.max(0, subtotal - discountAmount + deliveryFee).toFixed(2));

  const handleApplyCoupon = async () => {
    setCouponError('');
    setCouponLoading(true);
    try {
      const res = await couponService.validateCoupon(couponInput, subtotal);
      if (res.valid) {
        setAppliedCoupon(res.data);
        setCouponInput(res.data.code);
      } else {
        setAppliedCoupon(null);
        setCouponError(res.message);
      }
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.recipient_name.trim()) errs.recipient_name = 'Please enter your name.';
    if (!formData.recipient_email.trim()) errs.recipient_email = 'Please enter your email.';
    else if (!/\S+@\S+\.\S+/.test(formData.recipient_email)) errs.recipient_email = 'That email address looks invalid.';
    if (!formData.recipient_phone.trim()) errs.recipient_phone = 'A contact telephone is required.';
    if (isDelivery && !formData.street_address.trim()) errs.street_address = 'Please enter a delivery address.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const finalizeOrder = async (paymentStatus = 'Pending') => {
    setLoading(true);
    const method = PAYMENT_OPTIONS.find((o) => o.id === paymentMethod)?.label || 'Cash on Delivery';
    const orderPayload = {
      customerName: formData.recipient_name,
      customerEmail: formData.recipient_email,
      customerPhone: formData.recipient_phone,
      shippingAddress: isDelivery
        ? `${formData.street_address}, ${formData.district}, ${formData.city}`
        : `Collection at ${restaurantSettings?.restaurantName || 'YEAK'}, ${restaurantSettings?.address || '48 Sisowath Quay'}`,
      paymentMethod: method,
      paymentStatus,
      deliveryMethod: effectiveFulfilment,
      fulfilment: effectiveFulfilment,
      status: paymentStatus === 'Paid' ? 'Confirmed' : 'Pending',
      items: cart.map((i) => ({
        productId: i.product.dishId ?? i.product.id,
        name: i.product.name,
        option: i.product.selectedOption || '',
        quantity: i.quantity,
        price: i.product.price,
      })),
      subtotal,
      discount: discountAmount,
      couponCode: appliedCoupon?.code || '',
      loyaltyPointsRedeemed: loyaltyPointsToRedeem,
      deliveryFee,
      total: grandTotal,
      notes: formData.notes,
    };

    let result = null;
    try {
      result = await orderService.createOrder(orderPayload);
    } catch {
      // Fall back to demo confirmation state
    }
    setKhqrOpen(false);
    clearCart();
    navigate('/order-success', {
      state: {
        order: result,
        orderNumber: result?.order_number || result?.orderId || result?.orderNumber || khqrRef || buildFallbackOrderNumber(),
        paymentMethod,
        paymentStatus,
        fulfilment: effectiveFulfilment,
        customerName: orderPayload.customerName,
        customerPhone: orderPayload.customerPhone,
        shippingAddress: orderPayload.shippingAddress,
        items: orderPayload.items,
        subtotal,
        deliveryFee,
        total: grandTotal,
        discount: discountAmount,
        couponCode: appliedCoupon?.code || '',
      },
    });
    setLoading(false);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      navigate('/shop');
      return;
    }
    if (!validate()) return;

    if (paymentMethod === 'BAKONG_KHQR') {
      setKhqrRef(buildFallbackOrderNumber());
      setKhqrOpen(true);
      return;
    }

    await finalizeOrder(paymentMethod === 'CREDIT_CARD' ? 'Paid' : 'Pending');
  };

  if (cart.length === 0) {
    return (
      <div className="nh-container nh-empty-cart">
        <h2>Nothing to check out</h2>
        <p className="nh-muted">Your order is empty.</p>
        <Link to="/shop" className="nh-btn nh-btn--gold" style={{ marginTop: 22 }}>Browse the menu</Link>
      </div>
    );
  }

  const field = (name, label, props = {}) => (
    <div className={props.wide ? 'is-wide' : ''}>
      <label className="nh-input-label" htmlFor={name}>{label}</label>
      <input id={name} name={name} className="nh-input" value={formData[name]} onChange={handleChange} {...props.input} />
      {errors[name] && <span className="nh-err" role="alert">{errors[name]}</span>}
    </div>
  );

  const khrTotal = Math.round(grandTotal * (Number(restaurantSettings?.exchangeRate) || 4080));
  const step1Done = Boolean(formData.recipient_name.trim() && formData.recipient_email.trim() && formData.recipient_phone.trim());
  const step2Done = !isDelivery || Boolean(formData.street_address.trim());

  return (
    <div className="nh-container nh-checkout-page">
      {/* Executive Checkout Topbar + 3-Step Progress */}
      <div className="nh-checkout-head">
        <div className="nh-checkout-head__left">
          <Link to="/cart" className="nh-back-link">
            <ArrowLeft size={15} />
            <span>{isKhmer ? 'ត្រឡប់ទៅកន្ត្រក' : 'Back to Order'}</span>
          </Link>
          <div>
            <span className="nh-label" style={{ display: 'block', marginBottom: 4 }}>
              {isKhmer ? 'ការទូទាត់ប្រាក់ប្រកបដោយសុវត្ថិភាព' : 'YEAK · Secure Checkout'}
            </span>
            <h1 className="nh-h2" style={{ margin: 0, fontSize: 'clamp(28px, 3.4vw, 40px)' }}>
              {isKhmer ? <>បញ្ជាក់ <em>ការកុម្ម៉ង់របស់អ្នក</em></> : <>Complete <em>your order</em></>}
            </h1>
          </div>
        </div>

        <div className="nh-checkout-steps" aria-label="Checkout progress">
          <span className={`nh-cstep ${step1Done ? 'is-done' : 'is-active'}`}>
            <i>{step1Done ? <Check size={11} /> : '01'}</i>
            {isKhmer ? 'ព័ត៌មានភ្ញៀវ' : 'Guest'}
          </span>
          <span className="nh-cstep__line" />
          <span className={`nh-cstep ${step2Done ? 'is-done' : step1Done ? 'is-active' : ''}`}>
            <i>{step2Done ? <Check size={11} /> : '02'}</i>
            {isKhmer ? 'ការដឹកជញ្ជូន' : 'Fulfilment'}
          </span>
          <span className="nh-cstep__line" />
          <span className="nh-cstep is-active">
            <i>03</i>
            {isKhmer ? 'ទូទាត់ប្រាក់' : 'Payment'}
          </span>
        </div>
      </div>

      <div className="nh-cart nh-checkout-grid">
        <form onSubmit={handlePlaceOrder} noValidate className="nh-checkout-form">
          <div className="nh-form-card nh-co-card">
            <div className="nh-form-card__title"><i>01</i><h3>{t('checkout.customerInfo')}</h3></div>
            <div className="nh-form-grid">
              {field('recipient_name', isKhmer ? 'ឈ្មោះពេញ *' : 'Full name *', { input: { placeholder: 'e.g. Kosal Vorn', autoComplete: 'name' } })}
              {field('recipient_email', isKhmer ? 'អ៊ីមែល *' : 'Email *', { input: { type: 'email', placeholder: 'name@example.com', autoComplete: 'email' } })}
              {field('recipient_phone', isKhmer ? 'លេខទូរស័ព្ទ *' : 'Contact telephone *', { wide: true, input: { type: 'tel', placeholder: '+855 12 345 678', autoComplete: 'tel' } })}
            </div>
          </div>

          <div className="nh-form-card nh-co-card">
            <div className="nh-form-card__title"><i>02</i><h3>{t('checkout.deliveryOrPickup')}</h3></div>
            <div className="nh-choice-grid" role="radiogroup" aria-label="Fulfilment">
              {canDeliver && (
                <button type="button" role="radio" aria-checked={isDelivery} className={`nh-choice ${isDelivery ? 'is-on' : ''}`} onClick={() => setFulfilment('delivery')}>
                  <Truck size={20} /><div><b>{isKhmer ? 'ដឹកជញ្ជូនដល់ទីកន្លែង' : 'Courier Delivery'}</b><small>~{estMins} mins · {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}</small></div>
                </button>
              )}
              {canPickup && (
                <button type="button" role="radio" aria-checked={!isDelivery} className={`nh-choice ${!isDelivery ? 'is-on' : ''}`} onClick={() => setFulfilment('pickup')}>
                  <Store size={20} /><div><b>{isKhmer ? 'មកទទួលផ្ទាល់នៅភោជនីយដ្ឋាន' : 'Counter Pickup'}</b><small>Collect at {restaurantSettings?.restaurantName || 'YEAK'} · Free</small></div>
                </button>
              )}
            </div>

            {isDelivery ? (
              <div className="nh-form-grid" style={{ marginTop: 22 }}>
                <div>
                  <label className="nh-input-label" htmlFor="city">City</label>
                  <select id="city" name="city" className="nh-select" value={formData.city} onChange={handleChange}>
                    {['Phnom Penh', 'Siem Reap', 'Battambang', 'Sihanoukville'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="nh-input-label" htmlFor="district">District</label>
                  <select id="district" name="district" className="nh-select" value={formData.district} onChange={handleChange}>
                    {['Daun Penh', 'Boeung Keng Kang', 'Chamkarmon', 'Toul Kork', 'Sen Sok'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                {field('street_address', isKhmer ? 'អាសយដ្ឋានដឹកជញ្ជូន *' : 'Delivery address *', { wide: true, input: { placeholder: 'Building, street, landmark', autoComplete: 'street-address' } })}
              </div>
            ) : (
              <div className="nh-pickup-box">
                <MapPin size={18} color="#d4b57c" />
                <div>
                  <strong>{restaurantSettings?.restaurantName || 'YEAK'} — Host Counter Collection</strong>
                  <span>{restaurantSettings?.address || '48 Sisowath Quay, Daun Penh, Phnom Penh'} · Ready in ~25 mins</span>
                </div>
              </div>
            )}

            <div style={{ marginTop: 22 }}>
              <label className="nh-input-label" htmlFor="notes">{isKhmer ? 'កំណត់ចំណាំផ្ទះបាយ' : 'Kitchen & delivery notes'}</label>
              <textarea id="notes" name="notes" className="nh-textarea" value={formData.notes} onChange={handleChange} placeholder="Allergies, spice preference, gate code, or special requests…" />
            </div>
          </div>

          <div className="nh-form-card nh-co-card">
            <div className="nh-form-card__title"><i>03</i><h3>{t('checkout.paymentMethod')}</h3></div>
            <div style={{ display: 'grid', gap: 12 }} role="radiogroup" aria-label="Payment method">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button key={opt.id} type="button" role="radio" aria-checked={paymentMethod === opt.id} className={`nh-choice ${paymentMethod === opt.id ? 'is-on' : ''}`} onClick={() => setPaymentMethod(opt.id)}>
                    <Icon size={20} />
                    <div style={{ flex: 1 }}>
                      <b style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        {opt.title}
                        {opt.badge && <span className="nh-choice__badge">{opt.badge}</span>}
                      </b>
                      <small>{opt.sub}</small>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="nh-co-trust-inline">
              <ShieldCheck size={15} color="#d4b57c" />
              <span>
                {isKhmer
                  ? 'គាំទ្រការស្កេន Bakong KHQR ផ្ទាល់ពីធនាគារ ABA, ACLEDA, Wing និងគ្រប់ធនាគារនៅកម្ពុជា។'
                  : 'Verified NBC Bakong KHQR integration with automatic real-time payment confirmation.'}
              </span>
            </div>
          </div>
        </form>

        <aside className="nh-summary nh-co-summary" aria-label="Order summary">
          <div className="nh-co-summary__head">
            <h3>{t('checkout.summary')}</h3>
            <span className="nh-co-eta">
              <Clock size={12} /> {isDelivery ? `~${estMins} min` : '~25 min'}
            </span>
          </div>
          <div className="nh-sum-items">
            {cart.map((item) => (
              <div className="nh-sum-item" key={item.product.id}>
                <img src={item.product.image} alt="" />
                <div>
                  {item.product.name}
                  <small>Qty {item.quantity}{item.product.selectedOption ? ` · ${item.product.selectedOption}` : ''}</small>
                </div>
                <b>${(Number(item.product.price) * item.quantity).toFixed(2)}</b>
              </div>
            ))}
          </div>
          {/* Dining Voucher / Promo Code */}
          <div style={{ margin: '16px 0', padding: '14px 0', borderTop: '1px solid rgba(255,255,255,0.08)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.16em', color: '#d4b57c', marginBottom: 8 }}>
              <Tag size={12} /> {isKhmer ? 'កូដបញ្ចុះតម្លៃ' : 'Dining Voucher / Promo Code'}
            </label>
            {appliedCoupon ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 10, background: 'rgba(182, 154, 112, 0.14)', border: '1px solid rgba(212, 181, 124, 0.4)' }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: '#f5f1e9' }}>
                  {appliedCoupon.code} · -${Number(appliedCoupon.discount_amount || 0).toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  style={{ background: 'none', border: 'none', color: '#d4b57c', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                  aria-label="Remove voucher"
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    className="nh-input"
                    style={{ flex: 1, height: 38, fontSize: 12.5, textTransform: 'uppercase', padding: '0 12px' }}
                    placeholder={isKhmer ? 'បញ្ចូលកូដ (ឧ. YEAK15)' : 'Enter voucher code'}
                    value={couponInput}
                    onChange={(e) => { setCouponInput(e.target.value); setCouponError(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleApplyCoupon(); } }}
                  />
                  <button
                    type="button"
                    className="nh-btn nh-btn--sm"
                    style={{ height: 38, padding: '0 14px', whiteSpace: 'nowrap' }}
                    onClick={handleApplyCoupon}
                    disabled={couponLoading || !couponInput.trim()}
                  >
                    {couponLoading ? '…' : (isKhmer ? 'ប្រើ' : 'Apply')}
                  </button>
                </div>
                <div className="nh-co-voucher-hints">
                  <span>{isKhmer ? 'សាកល្បង៖' : 'Try:'}</span>
                  {['YEAK15', 'KHMER10'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      className="nh-co-vchip"
                      onClick={() => { setCouponInput(code); setCouponError(''); }}
                    >
                      {code}
                    </button>
                  ))}
                </div>
                {couponError && (
                  <p style={{ fontSize: 11.5, color: '#fca5a5', margin: '6px 0 0' }}>{couponError}</p>
                )}
              </>
            )}
            {maxRedeemPts >= 100 && (
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 10, padding: '8px 10px', borderRadius: 10, background: 'rgba(212,181,124,0.08)', border: '1px solid rgba(212,181,124,0.28)', cursor: 'pointer', fontSize: 12 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#f5f1e9' }}>
                  <input
                    type="checkbox"
                    checked={useLoyaltyPoints}
                    onChange={(e) => setUseLoyaltyPoints(e.target.checked)}
                  />
                  <Award size={14} color="#d4b57c" />
                  {isKhmer ? `ប្រើពិន្ទុ ${maxRedeemPts} pts` : `Redeem ${maxRedeemPts} YEAK pts`}
                </span>
                <strong style={{ color: '#d4b57c' }}>-${(maxRedeemPts / 100).toFixed(2)}</strong>
              </label>
            )}
          </div>

          <div className="nh-sum-row"><span>{isKhmer ? 'សរុបរង' : 'Subtotal'}</span><b>${subtotal.toFixed(2)}</b></div>
          {discountAmount > 0 && (
            <div className="nh-sum-row" style={{ color: '#d4b57c' }}>
              <span>{appliedCoupon ? `Voucher (${appliedCoupon.code})` : `Discount (${discountPercent}%)`}</span>
              <b>-${discountAmount.toFixed(2)}</b>
            </div>
          )}
          <div className="nh-sum-row"><span>{isDelivery ? (isKhmer ? 'ថ្លៃដឹកជញ្ជូន' : 'Delivery fee') : (isKhmer ? 'មកទទួលផ្ទាល់' : 'Pickup')}</span><b>{deliveryFee === 0 ? (isKhmer ? 'ឥតគិតថ្លៃ' : 'Free') : `$${deliveryFee.toFixed(2)}`}</b></div>
          <div className="nh-sum-total">
            <div>
              <span>{isKhmer ? 'សរុបត្រូវបង់' : 'Total (incl. 10% VAT)'}</span>
              <small className="nh-co-khr">≈ ៛{khrTotal.toLocaleString()} KHR</small>
            </div>
            <strong>${grandTotal.toFixed(2)}</strong>
          </div>
          <button type="button" className="nh-btn nh-btn--gold nh-btn--block" onClick={handlePlaceOrder} disabled={loading}>
            <Lock size={14} /> {loading ? 'Placing order…' : `${t('checkout.placeOrder')} · $${grandTotal.toFixed(2)}`}
          </button>
          <p className="nh-co-foot-note">
            <ShieldCheck size={12} /> {isKhmer ? 'ការទូទាត់មានសុវត្ថិភាព · តាមដានស្ថានភាពផ្ទាល់' : 'Encrypted checkout · Live kitchen tracking'}
          </p>
        </aside>
      </div>

      <BakongKhqrModal
        open={khqrOpen}
        amountUsd={grandTotal}
        reference={khqrRef}
        customerName={formData.recipient_name}
        loading={loading}
        onClose={() => setKhqrOpen(false)}
        onConfirmPaid={() => finalizeOrder('Paid')}
      />
    </div>
  );
}

export default Checkout;
