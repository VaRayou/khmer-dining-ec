import React, { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight, Truck, Sparkles, Utensils } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { productService } from '../../services/productService';

const QUICK_KITCHEN_NOTES = ['Less spicy', 'No peanuts', 'Sauce on side', 'Extra herbs'];

function CartDrawer({ isOpen, onClose }) {
  const {
    cart,
    cartCount,
    subtotal,
    shippingFee,
    grandTotal,
    restaurantSettings,
    includeCutlery,
    setIncludeCutlery,
    kitchenNote,
    setKitchenNote,
    addToCart,
    updateQuantity,
    removeFromCart,
  } = useCart();
  const { isKhmer, translateDish } = useLanguage();
  const navigate = useNavigate();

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

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const go = (path) => {
    onClose();
    navigate(path);
  };

  const freeOver = Number(restaurantSettings?.delivery?.freeDeliveryOver ?? 100);
  const remainingForFree = Math.max(0, freeOver - subtotal);
  const freeProgress = freeOver > 0 ? Math.min(100, (subtotal / freeOver) * 100) : 100;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="nh-cart-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your dining order"
            className="nh-cart-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.38, ease: [0.22, 0.8, 0.24, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="nh-cart-drawer__head">
              <div>
                <span className="nh-label">{isKhmer ? 'ការកុម្ម៉ង់របស់អ្នក' : 'Your Order'}</span>
                <h3>
                  {cartCount}{' '}
                  {isKhmer ? 'មុខម្ហូប' : cartCount === 1 ? 'dish' : 'dishes'}
                </h3>
              </div>
              <button
                type="button"
                className="nh-cart-drawer__close"
                onClick={onClose}
                aria-label="Close order drawer"
              >
                <X size={17} />
              </button>
            </div>

            {cart.length > 0 && freeOver > 0 && (
              <div className="nh-cart-drawer__perk">
                <div className="nh-cart-drawer__perk-row">
                  <Truck size={13} />
                  <span>
                    {remainingForFree === 0
                      ? isKhmer ? 'ទទួលបានការដឹកជញ្ជូនឥតគិតថ្លៃ!' : 'Complimentary delivery unlocked'
                      : isKhmer
                        ? `បន្ថែម $${remainingForFree.toFixed(2)} ទៀតសម្រាប់ដឹកជញ្ជូនឥតគិតថ្លៃ`
                        : `Add $${remainingForFree.toFixed(2)} more for free delivery`}
                  </span>
                </div>
                <div className="nh-cart-drawer__bar">
                  <span style={{ width: `${freeProgress}%` }} />
                </div>
              </div>
            )}

            <div className="nh-cart-drawer__body">
              {cart.length === 0 ? (
                <div className="nh-cart-drawer__empty">
                  <div className="nh-cart-drawer__empty-ico">
                    <ShoppingBag size={28} color="#d4b57c" />
                  </div>
                  <strong>{isKhmer ? 'កន្ត្រករបស់អ្នកនៅទំនេរ' : 'Your dining order is empty'}</strong>
                  <p>
                    {isKhmer
                      ? 'ស្វែងយល់ពីមុខម្ហូបខ្មែរប្រណីតរបស់យើងដើម្បីចាប់ផ្ដើម។'
                      : 'Explore our eight-course Khmer menu and signature dishes to begin.'}
                  </p>
                  <button type="button" className="nh-btn nh-btn--gold nh-btn--sm" onClick={() => go('/shop')}>
                    {isKhmer ? 'មើលមុខម្ហូប' : 'Explore our menu'}
                  </button>
                </div>
              ) : (
                cart.map((item) => {
                  const p = item.product;
                  const dish = translateDish(p);
                  return (
                    <div className="nh-drawer-item" key={p.id}>
                      <Link to={`/shop/${p.dishId ?? p.id}`} onClick={onClose} className="nh-drawer-item__img">
                        <img src={p.image} alt={dish.name} />
                      </Link>
                      <div className="nh-drawer-item__info">
                        <div className="nh-drawer-item__top">
                          <div>
                            <Link to={`/shop/${p.dishId ?? p.id}`} onClick={onClose} className="nh-drawer-item__name">
                              {dish.name}
                            </Link>
                            {!isKhmer && p.nameKh && (
                              <span className="nh-drawer-item__kh" lang="km">{p.nameKh}</span>
                            )}
                          </div>
                          <button
                            type="button"
                            className="nh-drawer-item__del"
                            onClick={() => removeFromCart(p.id)}
                            aria-label={`Remove ${dish.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {p.selectedOption && <span className="nh-drawer-item__opt">{p.selectedOption}</span>}

                        <div className="nh-drawer-item__row">
                          <div className="nh-stepper" role="group" aria-label="Quantity">
                            <button
                              type="button"
                              onClick={() => updateQuantity(p.id, item.quantity - 1)}
                              aria-label="Decrease quantity"
                            >
                              <Minus size={12} />
                            </button>
                            <span>{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(p.id, item.quantity + 1)}
                              disabled={item.quantity >= (p.stock || 99)}
                              aria-label="Increase quantity"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                          <strong className="nh-drawer-item__price">
                            ${(Number(p.price) * item.quantity).toFixed(2)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {cart.length > 0 && pairingSuggestions.length > 0 && (
                <div className="nh-drawer-upsell">
                  <div className="nh-drawer-upsell__head">
                    <Sparkles size={13} color="#d4b57c" />
                    <span>{isKhmer ? 'ស័ក្តិសមជាមួយ' : 'Pairs well with your order'}</span>
                  </div>
                  <div className="nh-drawer-upsell__list">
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
                            <Plus size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {cart.length > 0 && (
                <div className="nh-drawer-prefs">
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
                  <label className="nh-drawer-cutlery">
                    <span className="nh-drawer-cutlery__left">
                      <Utensils size={13} color="#d4b57c" />
                      <span>{isKhmer ? 'ភ្ជាប់ស្លាបព្រា និងក្រដាសជូតមាត់' : 'Include cutlery & napkins'}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={includeCutlery}
                      onChange={(e) => setIncludeCutlery(e.target.checked)}
                    />
                  </label>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="nh-cart-drawer__foot">
                <div className="nh-sum-row">
                  <span>{isKhmer ? 'សរុបរង' : 'Subtotal'}</span>
                  <b>${subtotal.toFixed(2)}</b>
                </div>
                <div className="nh-sum-row">
                  <span>{isKhmer ? 'ការដឹកជញ្ជូន' : 'Delivery'}</span>
                  <b>{shippingFee === 0 ? (isKhmer ? 'ឥតគិតថ្លៃ' : 'Free') : `$${shippingFee.toFixed(2)}`}</b>
                </div>
                <div className="nh-sum-total" style={{ paddingTop: 12, marginTop: 4 }}>
                  <span>{isKhmer ? 'សរុបទាំងអស់' : 'Total'}</span>
                  <strong style={{ fontSize: 30 }}>${grandTotal.toFixed(2)}</strong>
                </div>
                <button type="button" className="nh-btn nh-btn--gold nh-btn--block" onClick={() => go('/checkout')}>
                  {isKhmer ? 'បន្តទៅការទូទាត់' : 'Proceed to checkout'} <ArrowRight size={14} />
                </button>
                <button type="button" className="nh-btn nh-btn--ghost nh-btn--sm nh-btn--block" onClick={() => go('/cart')}>
                  {isKhmer ? 'មើលកន្ត្រកពេញលេញ' : 'View full cart'}
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default CartDrawer;
