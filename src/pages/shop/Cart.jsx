import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Truck, Sparkles, Utensils, Tag, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { couponService } from '../../services/couponService';
import { productService } from '../../services/productService';

const QUICK_KITCHEN_NOTES = ['Less spicy', 'No peanuts', 'Sauce on side', 'Extra herbs'];

function Cart() {
  const {
    cart,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    shippingFee,
    restaurantSettings,
    includeCutlery,
    setIncludeCutlery,
    kitchenNote,
    setKitchenNote,
  } = useCart();
  const { isKhmer, t, translateDish, translateCategory } = useLanguage();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMsg, setCouponMsg] = useState({ type: '', text: '' });

  const freeOver = Number(restaurantSettings?.delivery?.freeDeliveryOver ?? 100);
  const remainingForFree = Math.max(0, freeOver - subtotal);
  const freeProgress = freeOver > 0 ? Math.min(100, (subtotal / freeOver) * 100) : 100;

  const discountAmount = appliedCoupon ? Number(appliedCoupon.discount_amount || 0) : 0;
  const grandTotal = Number(Math.max(0, subtotal - discountAmount + shippingFee).toFixed(2));

  const pairingSuggestions = useMemo(() => {
    if (!cart.length) return [];
    const inCartIds = new Set(cart.map((i) => String(i.product.id)));
    const all = productService.getCachedProducts();
    const drinksAndDesserts = all.filter((p) => {
      if (inCartIds.has(String(p.id)) || p.availability === 'Sold Out' || p.stock <= 0) return false;
      const cat = String(p.category || '').toLowerCase();
      return cat.includes('drink') || cat.includes('dessert') || cat.includes('beverage') || cat.includes('cocktail');
    });
    if (drinksAndDesserts.length >= 2) return drinksAndDesserts.slice(0, 3);
    const extras = all.filter((p) => !inCartIds.has(String(p.id)) && p.availability !== 'Sold Out' && p.stock > 0);
    return [...drinksAndDesserts, ...extras.filter((e) => !drinksAndDesserts.some((d) => d.id === e.id))].slice(0, 3);
  }, [cart]);

  const toggleQuickNote = (tag) => {
    const parts = kitchenNote
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = parts.some((p) => p.toLowerCase() === tag.toLowerCase());
    const next = exists ? parts.filter((p) => p.toLowerCase() !== tag.toLowerCase()) : [...parts, tag];
    setKitchenNote(next.join(', '));
  };

  const applyCoupon = async (e) => {
    e.preventDefault();
    setCouponLoading(true);
    setCouponMsg({ type: '', text: '' });
    try {
      const res = await couponService.validateCoupon(couponCode, subtotal);
      if (res.valid) {
        setAppliedCoupon(res.data);
        setCouponCode(res.data.code);
        setCouponMsg({
          type: 'ok',
          text: `${res.data.code} applied (-$${Number(res.data.discount_amount).toFixed(2)})`,
        });
      } else {
        setAppliedCoupon(null);
        setCouponMsg({ type: 'err', text: res.message || 'Invalid voucher. Try YEAK15 or KHMER10.' });
      }
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponMsg({ type: '', text: '' });
  };

  if (cart.length === 0) {
    return (
      <div className="nh-container nh-empty-cart">
        <ShoppingBag size={42} color="#b69a70" />
        <h2>{t('cart.empty')}</h2>
        <p className="nh-muted">{isKhmer ? 'ជ្រើសរើសមុខម្ហូបពីបញ្ជីរបស់យើងដើម្បីចាប់ផ្ដើម។' : "Add a few dishes from tonight's menu to begin."}</p>
        <Link to="/shop" className="nh-btn nh-btn--gold" style={{ marginTop: 22 }}>{t('cart.browse')} <ArrowRight size={14} /></Link>
      </div>
    );
  }

  return (
    <div className="nh-container">
      <div className="nh-section-head" style={{ padding: '56px 0 0', marginBottom: 36 }}>
        <div>
          <span className="nh-label">{t('cart.title')}</span>
          <h1 className="nh-h1" style={{ fontSize: 'clamp(40px, 5vw, 72px)', marginTop: 14 }}>
            {isKhmer ? <>ពិនិត្យ <em>ការកុម្ម៉ង់</em></> : <>Order <em>review</em></>}
          </h1>
        </div>
        <button type="button" className="nh-remove" onClick={clearCart}><Trash2 size={13} /> {isKhmer ? 'សម្អាតកន្ត្រក' : 'Clear order'}</button>
      </div>

      <div className="nh-cart">
        <div>
          {freeOver > 0 && (
            <div className="nh-cart-drawer__perk" style={{ borderRadius: 14, marginBottom: 20, border: '1px solid rgba(212,181,124,0.22)' }}>
              <div className="nh-cart-drawer__perk-row">
                <Truck size={14} />
                <span>
                  {remainingForFree === 0
                    ? isKhmer ? 'ទទួលបានការដឹកជញ្ជូនឥតគិតថ្លៃ!' : 'Complimentary Phnom Penh delivery unlocked'
                    : isKhmer
                      ? `បន្ថែម $${remainingForFree.toFixed(2)} ទៀតសម្រាប់ដឹកជញ្ជូនឥតគិតថ្លៃ`
                      : `Add $${remainingForFree.toFixed(2)} more for complimentary delivery`}
                </span>
              </div>
              <div className="nh-cart-drawer__bar">
                <span style={{ width: `${freeProgress}%` }} />
              </div>
            </div>
          )}

          {cart.map((item) => {
            const p = item.product;
            const dish = translateDish(p);
            return (
              <div className="nh-line-item" key={p.id}>
                <Link to={`/shop/${p.dishId ?? p.id}`} className="nh-line-item__img"><img src={p.image} alt={dish.name} loading="lazy" decoding="async" /></Link>
                <div>
                  <h3>
                    <Link to={`/shop/${p.dishId ?? p.id}`}>{dish.name}</Link>
                    {!isKhmer && p.nameKh && (
                      <span style={{ display: 'block', fontSize: 13, color: 'rgba(212,181,124,0.85)', fontWeight: 400, marginTop: 2 }} lang="km">
                        {p.nameKh}
                      </span>
                    )}
                  </h3>
                  <div className="nh-line-item__opt">
                    {translateCategory(p.category)}{p.selectedOption ? ` · ${p.selectedOption}` : ''} · ${Number(p.price).toFixed(2)} {isKhmer ? 'ក្នុងមួយមុខ' : 'each'}
                  </div>
                  <div className="nh-line-item__row">
                    <div className="nh-qty nh-qty--sm" role="group" aria-label={`Quantity of ${dish.name}`}>
                      <button type="button" onClick={() => updateQuantity(p.id, item.quantity - 1)} aria-label="Decrease quantity"><Minus size={14} /></button>
                      <input type="number" value={item.quantity} readOnly aria-label="Quantity" />
                      <button type="button" onClick={() => updateQuantity(p.id, item.quantity + 1)} aria-label="Increase quantity" disabled={item.quantity >= (p.stock || 99)}><Plus size={14} /></button>
                    </div>
                  </div>
                </div>
                <div className="nh-line-item__total">
                  <span className="nh-price">${(Number(p.price) * item.quantity).toFixed(2)}</span>
                  <button type="button" className="nh-remove" onClick={() => removeFromCart(p.id)}><Trash2 size={13} /> {isKhmer ? 'លុប' : 'Remove'}</button>
                </div>
              </div>
            );
          })}

          {pairingSuggestions.length > 0 && (
            <div className="nh-drawer-upsell" style={{ marginTop: 28 }}>
              <div className="nh-drawer-upsell__head">
                <Sparkles size={14} color="#d4b57c" />
                <span>{isKhmer ? 'ស័ក្តិសមជាមួយការកុម្ម៉ង់របស់អ្នក' : 'Sommelier & Kitchen Pairings'}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                {pairingSuggestions.map((sug) => {
                  const sugDish = translateDish(sug);
                  return (
                    <div className="nh-drawer-upsell__card" key={sug.id}>
                      <img src={sug.image} alt={sugDish.name} loading="lazy" decoding="async" />
                      <div className="nh-drawer-upsell__info">
                        <strong>{sugDish.name}</strong>
                        <span>${Number(sug.price).toFixed(2)}</span>
                      </div>
                      <button
                        type="button"
                        className="nh-drawer-upsell__btn"
                        onClick={() => addToCart(sug, 1)}
                        aria-label={`Add ${sugDish.name}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="nh-drawer-prefs" style={{ marginTop: 24 }}>
            <div className="nh-drawer-prefs__notes">
              <span className="nh-drawer-prefs__label">
                {isKhmer ? 'កំណត់ចំណាំផ្ទះបាយ' : 'Kitchen Preferences'}
              </span>
              <div className="nh-drawer-prefs__chips">
                {QUICK_KITCHEN_NOTES.map((tag) => {
                  const active = kitchenNote.toLowerCase().includes(tag.toLowerCase());
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`nh-drawer-pref-chip ${active ? 'is-on' : ''}`}
                      onClick={() => toggleQuickNote(tag)}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="nh-drawer-cutlery" style={{ maxWidth: 420 }}>
              <span className="nh-drawer-cutlery__left">
                <Utensils size={14} color="#d4b57c" />
                <span>{isKhmer ? 'ភ្ជាប់ស្លាបព្រា និងក្រដាសជូតមាត់' : 'Include cutlery & napkins'}</span>
              </span>
              <input
                type="checkbox"
                checked={includeCutlery}
                onChange={(e) => setIncludeCutlery(e.target.checked)}
              />
            </label>
          </div>

          <Link to="/shop" className="nh-link-arrow" style={{ marginTop: 30 }}>
            {isKhmer ? 'បន្តជ្រើសរើសមុខម្ហូប' : 'Continue browsing'}
          </Link>
        </div>

        <aside className="nh-summary" aria-label="Order summary">
          <h3>{isKhmer ? 'សង្ខេបការកុម្ម៉ង់' : 'Summary'}</h3>
          <div className="nh-sum-row"><span>{isKhmer ? 'សរុបរង' : 'Subtotal'}</span><b>${subtotal.toFixed(2)}</b></div>
          {discountAmount > 0 && (
            <div className="nh-sum-row" style={{ color: '#8cc987' }}>
              <span>Voucher ({appliedCoupon?.code})</span>
              <b>-${discountAmount.toFixed(2)}</b>
            </div>
          )}
          <div className="nh-sum-row"><span>{isKhmer ? 'ថ្លៃដឹកជញ្ជូន' : 'Delivery fee'}</span><b>{shippingFee === 0 ? (isKhmer ? 'ឥតគិតថ្លៃ' : 'Free') : `$${shippingFee.toFixed(2)}`}</b></div>
          {shippingFee > 0 && <span className="nh-free-note">Complimentary delivery on orders of ${freeOver} or more. Collection is always free.</span>}
          <div className="nh-sum-total"><span>{isKhmer ? 'សរុបទាំងអស់' : 'Grand total'}</span><strong>${grandTotal.toFixed(2)}</strong></div>

          {appliedCoupon ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, background: 'rgba(127, 174, 122, 0.12)', border: '1px solid rgba(127, 174, 122, 0.35)', fontSize: 12 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#a8d9a3' }}>
                <Tag size={13} /> <strong>{appliedCoupon.code}</strong> (-${discountAmount.toFixed(2)})
              </span>
              <button type="button" onClick={removeCoupon} style={{ background: 'none', border: 0, color: '#c7c1b6', cursor: 'pointer', padding: 2 }} aria-label="Remove voucher">
                <X size={14} />
              </button>
            </div>
          ) : (
            <form onSubmit={applyCoupon} style={{ display: 'flex', gap: 8 }}>
              <input
                className="nh-input"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder={isKhmer ? 'លេខកូដបញ្ចុះតម្លៃ (ឧ. YEAK15)' : 'Dining voucher (e.g. YEAK15)'}
                aria-label="Dining voucher"
              />
              <button type="submit" className="nh-btn nh-btn--sm" disabled={couponLoading}>
                {couponLoading ? '…' : (isKhmer ? 'ប្រើ' : 'Apply')}
              </button>
            </form>
          )}
          {couponMsg.text && <span className={couponMsg.type === 'ok' ? 'nh-free-note' : 'nh-err'}>{couponMsg.text}</span>}

          <button
            type="button"
            className="nh-btn nh-btn--gold nh-btn--block"
            onClick={() => navigate('/checkout', { state: { appliedCoupon } })}
          >
            {isKhmer ? 'បន្តទៅការទូទាត់' : 'Proceed to checkout'} <ArrowRight size={14} />
          </button>
        </aside>
      </div>
    </div>
  );
}

export default Cart;
