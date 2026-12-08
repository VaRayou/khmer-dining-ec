import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';

const COUPONS = {
  YEAK10: { percent: 10, message: '10% house discount applied.' },
  INSTA10: { percent: 10, message: '10% house discount applied.' },
  LUNA10: { percent: 10, message: '10% house discount applied.' },
  VIP20: { percent: 20, message: '20% VIP discount applied.' },
};

function Cart() {
  const { cart, updateQuantity, removeFromCart, clearCart, subtotal, shippingFee } = useCart();
  const { isKhmer, t } = useLanguage();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponMsg, setCouponMsg] = useState({ type: '', text: '' });

  const discountAmount = Number(((subtotal * discountPercent) / 100).toFixed(2));
  const grandTotal = Number((subtotal - discountAmount + shippingFee).toFixed(2));

  const applyCoupon = (e) => {
    e.preventDefault();
    const found = COUPONS[couponCode.trim().toUpperCase()];
    if (found) {
      setDiscountPercent(found.percent);
      setCouponMsg({ type: 'ok', text: found.message });
    } else {
      setDiscountPercent(0);
      setCouponMsg({ type: 'err', text: 'This code is not valid. Try YEAK10.' });
    }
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
          {cart.map((item) => {
            const p = item.product;
            return (
              <div className="nh-line-item" key={p.id}>
                <Link to={`/shop/${p.dishId ?? p.id}`} className="nh-line-item__img"><img src={p.image} alt={p.name} /></Link>
                <div>
                  <h3><Link to={`/shop/${p.dishId ?? p.id}`}>{p.name}</Link></h3>
                  <div className="nh-line-item__opt">
                    {p.category}{p.selectedOption ? ` · ${p.selectedOption}` : ''} · ${Number(p.price).toFixed(2)} each
                  </div>
                  <div className="nh-line-item__row">
                    <div className="nh-qty nh-qty--sm" role="group" aria-label={`Quantity of ${p.name}`}>
                      <button type="button" onClick={() => updateQuantity(p.id, item.quantity - 1)} aria-label="Decrease quantity"><Minus size={14} /></button>
                      <input type="number" value={item.quantity} readOnly aria-label="Quantity" />
                      <button type="button" onClick={() => updateQuantity(p.id, item.quantity + 1)} aria-label="Increase quantity" disabled={item.quantity >= (p.stock || 99)}><Plus size={14} /></button>
                    </div>
                  </div>
                </div>
                <div className="nh-line-item__total">
                  <span className="nh-price">${(Number(p.price) * item.quantity).toFixed(2)}</span>
                  <button type="button" className="nh-remove" onClick={() => removeFromCart(p.id)}><Trash2 size={13} /> Remove</button>
                </div>
              </div>
            );
          })}
          <Link to="/shop" className="nh-link-arrow" style={{ marginTop: 30 }}>Continue browsing</Link>
        </div>

        <aside className="nh-summary" aria-label="Order summary">
          <h3>Summary</h3>
          <div className="nh-sum-row"><span>Subtotal</span><b>${subtotal.toFixed(2)}</b></div>
          {discountAmount > 0 && <div className="nh-sum-row"><span>Discount ({discountPercent}%)</span><b>-${discountAmount.toFixed(2)}</b></div>}
          <div className="nh-sum-row"><span>Delivery fee</span><b>{shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}</b></div>
          {shippingFee > 0 && <span className="nh-free-note">Free delivery on orders of $100 or more. Collection is always free.</span>}
          <div className="nh-sum-total"><span>Grand total</span><strong>${grandTotal.toFixed(2)}</strong></div>

          <form onSubmit={applyCoupon} style={{ display: 'flex', gap: 8 }}>
            <input className="nh-input" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="Promo code" aria-label="Promo code" />
            <button type="submit" className="nh-btn nh-btn--sm">Apply</button>
          </form>
          {couponMsg.text && <span className={couponMsg.type === 'ok' ? 'nh-free-note' : 'nh-err'}>{couponMsg.text}</span>}

          <button
            type="button"
            className="nh-btn nh-btn--gold nh-btn--block"
            onClick={() => navigate('/checkout', { state: { discountPercent } })}
          >
            Proceed to checkout <ArrowRight size={14} />
          </button>
        </aside>
      </div>
    </div>
  );
}

export default Cart;
