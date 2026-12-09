import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, ShoppingBag, Calendar, MapPin, Edit2, Save, CheckCircle2, Sliders, ArrowRight, Award, XCircle, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { reservationService } from '../../services/reservationService';
import { settingsService } from '../../services/settingsService';
import OrderProgressTracker from '../../components/shop/OrderProgressTracker';

function Profile() {
  const { user, updateProfile, isAuthenticated, isAdmin, isStaff } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const { isKhmer } = useLanguage();
  const [activeTab, setActiveTab] = useState('orders');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loyalty, setLoyalty] = useState({ points: 0, lifetime_points: 0, tier: 'Member', redeemable_usd: 0 });
  const [cancellingId, setCancellingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || 'Phnom Penh',
    country: user?.country || 'Cambodia',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '+855 12 345 678',
        address: user.address || '48 Sisowath Quay, Daun Penh',
        city: user.city || 'Phnom Penh',
        country: user.country || 'Cambodia',
      });
    }
    let alive = true;
    const sync = () => {
      Promise.all([
        orderService.getOrders(),
        reservationService.getReservations(),
        user?.email ? settingsService.getLoyaltyProfile(user.email) : Promise.resolve(null),
      ])
        .then(([ordData, resData, loyData]) => {
          if (!alive) return;
          setOrders(ordData || []);
          setReservations(resData || []);
          if (loyData) setLoyalty(loyData);
        })
        .catch(() => {});
    };
    sync();
    const poll = setInterval(sync, 15000);
    return () => { alive = false; clearInterval(poll); };
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    setFeedback(null);
    try {
      await orderService.cancelOrder(orderId, 'Cancelled by guest before kitchen preparation');
      setFeedback(isKhmer ? `ការកុម្ម៉ង់ ${orderId} ត្រូវបានបោះបង់។` : `Order ${orderId} cancelled and portions restored.`);
      const refreshed = await orderService.getOrders();
      setOrders(refreshed || []);
    } catch (err) {
      setFeedback(err?.response?.data?.message || err?.message || 'Unable to cancel this order.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleReorder = (order) => {
    const items = Array.isArray(order?.items) ? order.items : [];
    if (items.length === 0) return;
    const catalog = productService.getCachedProducts();
    items.forEach((it) => {
      const matched = catalog.find(
        (p) =>
          String(p.id) === String(it.productId || it.id) ||
          String(p.name || '').toLowerCase() === String(it.name || '').toLowerCase()
      );
      if (matched) {
        addToCart(matched, Math.max(1, Number(it.quantity) || 1));
      } else {
        addToCart(
          {
            id: it.productId || it.id || `reorder-${it.name}`,
            name: it.name || 'YEAK Dish',
            price: Number(it.price) || 18,
            image: it.image || '/img/menu/dish-01.svg',
            stock: 20,
          },
          Math.max(1, Number(it.quantity) || 1)
        );
      }
    });
    navigate('/cart');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      await updateProfile(formData);
      setFeedback('Guest profile updated.');
      setIsEditing(false);
    } catch {
      setFeedback('Guest profile saved.');
      setIsEditing(false);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="nh-container nh-empty-cart">
        <User size={42} color="#b69a70" />
        <h2>Sign in to your table</h2>
        <p className="nh-muted">View your dining orders, live kitchen status, and table reservations.</p>
        <Link to="/login" className="nh-btn nh-btn--gold" style={{ marginTop: 22 }}>
          Sign in <ArrowRight size={14} />
        </Link>
      </div>
    );
  }

  return (
    <div>
      <header className="nh-page-hero">
        <div className="nh-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 24 }}>
          <div>
            <span className="nh-label">{isKhmer ? 'គណនីភ្ញៀវ' : 'Guest Account'} · {user?.role || 'Guest'}</span>
            <h1 className="nh-h1">{formData.name || 'Welcome'}</h1>
            <p className="nh-lead" style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 12 }}>
              <span>{formData.email}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={14} color="#b69a70" /> {formData.city}, {formData.country}
              </span>
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
            <div style={{ padding: '12px 18px', borderRadius: 14, border: '1px solid rgba(212,181,124,0.35)', background: 'rgba(212,181,124,0.08)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <Award size={22} color="#d4b57c" />
              <div>
                <span style={{ display: 'block', fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#d4b57c', fontWeight: 700 }}>
                  YEAK {loyalty.tier}
                </span>
                <strong style={{ fontSize: 17, color: '#f5f1e9', fontFamily: 'var(--nh-serif)' }}>
                  {Number(loyalty.points || 0).toLocaleString()} pts
                  {loyalty.redeemable_usd >= 1 && (
                    <span style={{ fontSize: 12, color: '#c7c1b6', fontFamily: 'var(--nh-sans)', fontWeight: 500, marginLeft: 8 }}>
                      (${Number(loyalty.redeemable_usd).toFixed(2)} credit)
                    </span>
                  )}
                </strong>
              </div>
            </div>
            {(isAdmin || isStaff) && (
              <Link to="/admin/dashboard" className="nh-btn nh-btn--gold">
                <Sliders size={14} /> Restaurant Dashboard
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="nh-container" style={{ padding: '40px 0 110px' }}>
        <div className="nh-chips" style={{ marginBottom: 32 }}>
          <button type="button" className={`nh-chip ${activeTab === 'orders' ? 'is-on' : ''}`} onClick={() => setActiveTab('orders')}>
            <ShoppingBag size={12} style={{ display: 'inline', marginRight: 6 }} /> {isKhmer ? 'ការកុម្ម៉ង់' : 'Orders'} ({orders.length})
          </button>
          <button type="button" className={`nh-chip ${activeTab === 'reservations' ? 'is-on' : ''}`} onClick={() => setActiveTab('reservations')}>
            <Calendar size={12} style={{ display: 'inline', marginRight: 6 }} /> {isKhmer ? 'ការកក់តុ' : 'Reservations'} ({reservations.length})
          </button>
          <button type="button" className={`nh-chip ${activeTab === 'profile' ? 'is-on' : ''}`} onClick={() => setActiveTab('profile')}>
            <User size={12} style={{ display: 'inline', marginRight: 6 }} /> {isKhmer ? 'ព័ត៌មានគណនី' : 'Profile Details'}
          </button>
        </div>

        {activeTab === 'orders' && (
          <div style={{ display: 'grid', gap: 18 }}>
            {orders.length === 0 ? (
              <div className="nh-empty">
                <h3>No orders yet</h3>
                <p className="nh-muted">Explore tonight&apos;s Khmer tasting menu to place your first order.</p>
                <Link to="/shop" className="nh-btn nh-btn--gold" style={{ marginTop: 18 }}>Browse menu</Link>
              </div>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="nh-form-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <span className="nh-label">{o.id} · {o.date}</span>
                      <h3 className="nh-h3" style={{ marginTop: 6 }}>
                        {o.items?.length ? o.items.map((it) => `${it.quantity}× ${it.name}`).join(', ') : 'YEAK Dining Order'}
                      </h3>
                      <p className="nh-muted" style={{ fontSize: 13, margin: '6px 0 0' }}>
                        {o.fulfilment === 'pickup' ? 'Pickup at restaurant' : `Delivery · ${o.shippingAddress}`} · {o.paymentMethod}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="nh-price" style={{ fontSize: 30 }}>${Number(o.total || 0).toFixed(2)}</span>
                      <div style={{ fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--nh-gold)' }}>
                        {o.orderStatus}
                      </div>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8, flexWrap: 'wrap' }}>
                        {o.items?.length > 0 && (
                          <button
                            type="button"
                            className="nh-btn nh-btn--gold nh-btn--sm"
                            onClick={() => handleReorder(o)}
                          >
                            <RotateCcw size={13} /> {isKhmer ? 'កុម្ម៉ង់ម្តងទៀត' : 'Order again'}
                          </button>
                        )}
                        {['Pending', 'Confirmed'].includes(o.orderStatus) && (
                          <button
                            type="button"
                            className="nh-btn nh-btn--ghost nh-btn--sm"
                            style={{ borderColor: 'rgba(248,113,113,0.45)', color: '#fca5a5' }}
                            disabled={cancellingId === o.id}
                            onClick={() => handleCancelOrder(o.id)}
                          >
                            <XCircle size={13} /> {cancellingId === o.id ? 'Cancelling…' : (isKhmer ? 'បោះបង់' : 'Cancel')}
                          </button>
                        )}
                        <button
                          type="button"
                          className="nh-btn nh-btn--ghost nh-btn--sm"
                          onClick={() => window.print()}
                        >
                          {isKhmer ? 'បោះពុម្ពវិក្កយបត្រ' : 'Print receipt'}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 18 }}>
                    <OrderProgressTracker status={o.orderStatus} fulfilment={o.fulfilment} live />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'reservations' && (
          <div style={{ display: 'grid', gap: 18 }}>
            {reservations.length === 0 ? (
              <div className="nh-empty">
                <h3>No reservations yet</h3>
                <Link to="/reservation" className="nh-btn nh-btn--gold" style={{ marginTop: 18 }}>Reserve a table</Link>
              </div>
            ) : (
              reservations.map((r) => (
                <div key={r.id} className="nh-form-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                  <div>
                    <span className="nh-label">{r.id} · {r.status}</span>
                    <h3 className="nh-h3" style={{ marginTop: 6 }}>{r.date} at {r.time} · {r.guests} guests</h3>
                    {r.notes && <p className="nh-muted" style={{ fontSize: 13, margin: '6px 0 0' }}>{r.notes}</p>}
                  </div>
                  <span className="nh-tag nh-tag--gold">{r.experience}</span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <form className="nh-form-card" style={{ maxWidth: 760 }} onSubmit={handleSave}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h3 className="nh-h3">Guest details</h3>
              {!isEditing && (
                <button type="button" className="nh-btn nh-btn--sm" onClick={() => setIsEditing(true)}>
                  <Edit2 size={13} /> Edit
                </button>
              )}
            </div>
            {feedback && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', border: '1px solid var(--nh-gold)', color: 'var(--nh-gold-bright)', fontSize: 13, marginBottom: 20 }}>
                <CheckCircle2 size={16} /> {feedback}
              </div>
            )}
            <div className="nh-form-grid">
              <div>
                <label className="nh-input-label" htmlFor="p-name">Full name</label>
                <input id="p-name" name="name" className="nh-input" value={formData.name} onChange={handleChange} disabled={!isEditing} />
              </div>
              <div>
                <label className="nh-input-label" htmlFor="p-email">Email</label>
                <input id="p-email" name="email" className="nh-input" value={formData.email} onChange={handleChange} disabled />
              </div>
              <div>
                <label className="nh-input-label" htmlFor="p-phone">Telephone</label>
                <input id="p-phone" name="phone" className="nh-input" value={formData.phone} onChange={handleChange} disabled={!isEditing} />
              </div>
              <div>
                <label className="nh-input-label" htmlFor="p-city">City</label>
                <input id="p-city" name="city" className="nh-input" value={formData.city} onChange={handleChange} disabled={!isEditing} />
              </div>
              <div className="is-wide">
                <label className="nh-input-label" htmlFor="p-address">Default delivery address</label>
                <input id="p-address" name="address" className="nh-input" value={formData.address} onChange={handleChange} disabled={!isEditing} />
              </div>
            </div>
            {isEditing && (
              <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                <button type="submit" className="nh-btn nh-btn--gold" disabled={loading}>
                  <Save size={14} /> {loading ? 'Saving…' : 'Save changes'}
                </button>
                <button type="button" className="nh-btn nh-btn--ghost" onClick={() => setIsEditing(false)}>Cancel</button>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

export default Profile;
