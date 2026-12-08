import React, { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { CheckCircle2, Copy, Printer, Check } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { orderService } from '../../services/orderService';
import { settingsService, DEFAULT_SETTINGS } from '../../services/settingsService';
import OrderProgressTracker from '../../components/shop/OrderProgressTracker';

const PAYMENT_LABELS = {
  BAKONG_KHQR: 'NBC Bakong KHQR',
  CREDIT_CARD: 'Credit / Debit Card',
  COD: 'Pay on Delivery / Collection',
};

function OrderSuccess() {
  const { isKhmer } = useLanguage();
  const location = useLocation();
  const state = location.state || {};
  const order = state.order;
  const orderNumber = state.orderNumber || order?.order_number || order?.orderId || order?.id || 'ORD-CONFIRMED';
  const paymentMethod = PAYMENT_LABELS[state.paymentMethod] || state.paymentMethod || order?.paymentMethod || 'NBC Bakong KHQR';
  const paymentStatus = state.paymentStatus || order?.paymentStatus || (state.paymentMethod === 'BAKONG_KHQR' ? 'Paid' : 'Pending');
  const total = Number(state.total || order?.total || 0);
  const discount = Number(state.discount || order?.discount || 0);
  const deliveryFee = Number(state.deliveryFee ?? order?.shippingFee ?? 0);
  const subtotal = Number(state.subtotal || order?.subtotal || Math.max(0, total - deliveryFee + discount));
  const couponCode = state.couponCode || order?.couponCode || '';
  const pickup = state.fulfilment === 'pickup' || order?.fulfilment === 'pickup';
  const items = Array.isArray(state.items) && state.items.length
    ? state.items
    : (Array.isArray(order?.items) ? order.items : []);
  const customerName = state.customerName || order?.customerName || 'Valued Guest';
  const customerPhone = state.customerPhone || order?.customerPhone || '';
  const shippingAddress = state.shippingAddress || order?.shippingAddress || '48 Sisowath Quay, Phnom Penh';

  const [liveStatus, setLiveStatus] = useState(order?.orderStatus || (paymentStatus === 'Paid' ? 'Confirmed' : 'Pending'));
  const [copied, setCopied] = useState(false);
  const [cfg, setCfg] = useState(() => settingsService.getCachedSync() || DEFAULT_SETTINGS);

  useEffect(() => {
    settingsService.getSettings().then((s) => { if (s) setCfg(s); }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!orderNumber || orderNumber === 'ORD-CONFIRMED') return undefined;
    let alive = true;
    const syncStatus = async () => {
      try {
        const list = await orderService.getOrders();
        const found = (Array.isArray(list) ? list : []).find(
          (o) => String(o.id) === String(orderNumber) || String(o.order_number) === String(orderNumber)
        );
        if (alive && found?.orderStatus) {
          setLiveStatus(found.orderStatus);
        }
      } catch {
        // ignore transient poll errors
      }
    };
    syncStatus();
    const timer = setInterval(syncStatus, 10000);
    return () => { alive = false; clearInterval(timer); };
  }, [orderNumber]);

  const khrRate = Number(cfg?.exchangeRate) || 4080;
  const khrTotal = Math.round(total * khrRate);
  const vatIncluded = Number((total - total / 1.1).toFixed(2));
  const issuedAt = new Date().toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleCopy = () => {
    navigator.clipboard?.writeText(orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="nh-container">
      <div className="nh-success nh-success--receipt">
        <div className="no-print">
          <CheckCircle2 size={46} color="#d4b57c" />
          <span className="nh-label" style={{ display: 'block', marginTop: 18 }}>
            {isKhmer ? 'ការកុម្ម៉ង់ត្រូវបានបញ្ជាក់' : 'Order confirmed'}
          </span>
          <h1 className="nh-h1" style={{ fontSize: 'clamp(36px, 5vw, 58px)', margin: '10px 0 12px' }}>
            {isKhmer ? <>សូម <em>អរគុណ</em></> : <>Thank <em>you</em></>}
          </h1>
          <p className="nh-lead" style={{ margin: '0 auto 28px', maxWidth: 560 }}>
            {isKhmer
              ? pickup
                ? 'ផ្ទះបាយបានទទួលការកុម្ម៉ង់របស់អ្នកហើយ។ យើងនឹងជូនដំណឹងពេលមុខម្ហូបរួចរាល់សម្រាប់មកទទួល។'
                : 'ផ្ទះបាយបានទទួលការកុម្ម៉ង់របស់អ្នកហើយ ហើយកំពុងចាប់ផ្ដើមរៀបចំជូនអ្នក។'
              : pickup
                ? 'Our kitchen has received your order and will notify you the moment it is ready at the host counter.'
                : 'Our kitchen has received your order and will update your live tracker as each stage progresses.'}
          </p>

          <div style={{ marginBottom: 28, textAlign: 'left' }}>
            <OrderProgressTracker status={liveStatus} fulfilment={pickup ? 'pickup' : 'delivery'} live />
          </div>
        </div>

        {/* Authentic Fine-Dining Cotton-Paper Restaurant Receipt */}
        <article className="nh-receipt" aria-label="Official YEAK Dining Receipt">
          <div className="nh-receipt__edge nh-receipt__edge--top" aria-hidden="true" />

          <header className="nh-receipt__head">
            <img src="/img/yeak-logo.png" alt="YEAK" className="nh-receipt__crest" />
            <h2 className="nh-receipt__brand">{cfg.restaurantName || 'YEAK'}</h2>
            <p className="nh-receipt__tagline">MODERN KHMER FINE DINING · PHNOM PENH</p>
            <p className="nh-receipt__addr">
              {cfg.address || '48 Sisowath Quay, Daun Penh, Phnom Penh'}
              <br />
              Tel: {cfg.telephone || '+855 23 555 0148'} · VAT TIN: K002-902104812
            </p>
            <span className="nh-receipt__doc-title">
              {isKhmer ? 'វិក្កយបត្រអាហារផ្លូវការ · OFFICIAL GUEST CHECK' : 'OFFICIAL GUEST CHECK · TAX RECEIPT'}
            </span>
          </header>

          <div className="nh-receipt__rule" />

          {/* Receipt Metadata Grid */}
          <div className="nh-receipt__meta">
            <div>
              <span>CHECK NO.</span>
              <strong className="nh-receipt__mono">
                {orderNumber}
                <button
                  type="button"
                  className="nh-receipt__copy no-print"
                  onClick={handleCopy}
                  aria-label="Copy receipt number"
                  title="Copy order reference"
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                </button>
              </strong>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span>ISSUED</span>
              <strong>{issuedAt}</strong>
            </div>
            <div>
              <span>GUEST</span>
              <strong>{customerName}{customerPhone ? ` · ${customerPhone}` : ''}</strong>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span>SERVICE</span>
              <strong>{pickup ? 'Counter Pickup' : 'Courier Delivery'}</strong>
            </div>
          </div>

          {!pickup && shippingAddress && (
            <div className="nh-receipt__address-line">
              <span>DELIVER TO:</span> {shippingAddress}
            </div>
          )}

          <div className="nh-receipt__rule" />

          {/* Itemized Courses Table */}
          <table className="nh-receipt__table">
            <thead>
              <tr>
                <th>QTY</th>
                <th>COURSE / DISH</th>
                <th style={{ textAlign: 'right' }}>AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {items.length > 0 ? (
                items.map((it, idx) => {
                  const qty = Number(it.quantity) || 1;
                  const lineTotal = Number(it.total || (Number(it.price) || 0) * qty);
                  return (
                    <tr key={(it.productId || it.name || 'item') + idx}>
                      <td className="nh-receipt__qty">{qty}×</td>
                      <td>
                        <div className="nh-receipt__dish">{it.name || 'YEAK Signature Dish'}</div>
                        {it.option && <div className="nh-receipt__opt">{it.option}</div>}
                      </td>
                      <td className="nh-receipt__amt">${lineTotal.toFixed(2)}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td className="nh-receipt__qty">1×</td>
                  <td><div className="nh-receipt__dish">YEAK Fine Dining Tasting Order</div></td>
                  <td className="nh-receipt__amt">${subtotal.toFixed(2)}</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="nh-receipt__rule" />

          {/* Totals Breakdown */}
          <div className="nh-receipt__totals">
            <div className="nh-receipt__row">
              <span>Subtotal</span>
              <b>${subtotal.toFixed(2)}</b>
            </div>
            {discount > 0 && (
              <div className="nh-receipt__row nh-receipt__row--gold">
                <span>Dining Voucher {couponCode ? `(${couponCode})` : ''}</span>
                <b>-${discount.toFixed(2)}</b>
              </div>
            )}
            <div className="nh-receipt__row">
              <span>{pickup ? 'Counter Pickup' : 'Courier Delivery'}</span>
              <b>{deliveryFee === 0 ? 'Complimentary' : `$${deliveryFee.toFixed(2)}`}</b>
            </div>
            <div className="nh-receipt__row nh-receipt__row--muted">
              <span>VAT (10% included)</span>
              <span>${vatIncluded.toFixed(2)}</span>
            </div>

            <div className="nh-receipt__grand">
              <div>
                <span>TOTAL DUE (USD)</span>
                <small>EXCHANGE 1 USD = ៛{khrRate.toLocaleString()}</small>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong>${total.toFixed(2)}</strong>
                <small className="nh-receipt__khr">៛{khrTotal.toLocaleString()} KHR</small>
              </div>
            </div>
          </div>

          <div className="nh-receipt__rule" />

          {/* Payment Stamp & Footer */}
          <div className="nh-receipt__paybar">
            <div>
              <span className="nh-receipt__pay-label">PAYMENT METHOD</span>
              <strong className="nh-receipt__pay-val">{paymentMethod}</strong>
            </div>
            <span className={`nh-receipt__stamp ${String(paymentStatus).toLowerCase() === 'paid' ? 'is-paid' : ''}`}>
              {String(paymentStatus).toLowerCase() === 'paid' ? 'PAID · SETTLED' : 'PAY ON ARRIVAL'}
            </span>
          </div>

          <footer className="nh-receipt__foot">
            <p className="nh-receipt__kh-thanks">សូមអរគុណដែលបានអញ្ជើញមកពិសានៅភោជនីយដ្ឋាន យក្ស</p>
            <p>Thank you for dining with YEAK · We look forward to welcoming you again.</p>
          </footer>

          <div className="nh-receipt__edge nh-receipt__edge--bottom" aria-hidden="true" />
        </article>

        <div className="no-print" style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginTop: 32 }}>
          <button type="button" className="nh-btn nh-btn--gold" onClick={() => window.print()}>
            <Printer size={14} /> {isKhmer ? 'បោះពុម្ពវិក្កយបត្រ' : 'Print / Save Receipt'}
          </button>
          <Link to="/shop" className="nh-btn">{isKhmer ? 'ត្រឡប់ទៅមុខម្ហូប' : 'Back to the menu'}</Link>
          <Link to="/account" className="nh-btn">{isKhmer ? 'មើលការកុម្ម៉ង់របស់ខ្ញុំ' : 'View my orders'}</Link>
        </div>
      </div>
    </div>
  );
}

export default OrderSuccess;
