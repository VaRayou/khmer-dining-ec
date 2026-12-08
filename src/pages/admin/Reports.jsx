import React, { useState, useEffect, useMemo } from 'react';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { reservationService } from '../../services/reservationService';
import { settingsService } from '../../services/settingsService';
import Loader from '../../components/common/Loader';
import FormalInvoiceModal from '../../components/admin/FormalInvoiceModal';

const KHR_RATE = 4080;

function Reports() {
  const [reportType, setReportType] = useState('sales'); // 'sales' | 'invoices' | 'menu' | 'reservations'
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [tgSending, setTgSending] = useState(false);

  const handleSendTelegramSummary = async () => {
    setTgSending(true);
    try {
      const json = await settingsService.sendTelegramSummary();
      showFeedback(json?.message || 'Executive brief sent to Telegram!');
    } catch (err) {
      showFeedback(err?.response?.data?.message || 'Could not reach backend Telegram summary endpoint.');
    } finally {
      setTgSending(false);
    }
  };

  // Formal Invoice Modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  const showFeedback = (text) => {
    setFeedback(text);
    setTimeout(() => setFeedback(null), 3200);
  };

  useEffect(() => {
    let alive = true;
    Promise.all([
      orderService.getOrders().catch(() => []),
      productService.getProducts().catch(() => []),
      reservationService.getReservations().catch(() => []),
      settingsService.getAuditLogs(80),
    ])
      .then(([ord, prod, resv, logs]) => {
        if (!alive) return;
        setOrders(Array.isArray(ord) ? ord : []);
        setProducts(Array.isArray(prod) ? prod : []);
        setReservations(Array.isArray(resv) ? resv : []);
        setAuditLogs(Array.isArray(logs) ? logs : []);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const totalRevenue = useMemo(
    () => orders.filter((o) => o.orderStatus !== 'Cancelled').reduce((sum, o) => sum + Number(o.total || 0), 0),
    [orders]
  );

  const rows = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (reportType === 'sales' || reportType === 'invoices') {
      return orders
        .filter((o) => {
          if (!q) return true;
          return (
            String(o.id || '').toLowerCase().includes(q) ||
            String(o.customerName || '').toLowerCase().includes(q) ||
            String(o.paymentMethod || '').toLowerCase().includes(q) ||
            String(o.orderStatus || '').toLowerCase().includes(q)
          );
        })
        .map((o, idx) => {
          const total = Number(o.total || 0);
          const vat = Number((total * 0.1).toFixed(2));
          const sub = Number((total - vat).toFixed(2));
          return {
            id: o.id,
            invoiceNumber: `INV-${new Date().getFullYear()}-${String(idx + 1).padStart(3, '0')}`,
            customer: o.customerName || 'Guest',
            email: o.customerEmail || '',
            date: o.date || '—',
            subtotal: sub,
            vat,
            total,
            khr: Math.round(total * KHR_RATE),
            payment: o.paymentMethod || 'Bakong KHQR',
            paymentStatus: o.paymentStatus || 'Pending',
            status: o.orderStatus || 'Pending',
            raw: o,
          };
        });
    }
    if (reportType === 'menu') {
      return products.filter((p) => {
        if (!q) return true;
        return (
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q)
        );
      });
    }
    if (reportType === 'audit') {
      return auditLogs.filter((l) => {
        if (!q) return true;
        return (
          String(l.action || '').toLowerCase().includes(q) ||
          String(l.entity_id || '').toLowerCase().includes(q) ||
          String(l.details || '').toLowerCase().includes(q) ||
          String(l.actor || '').toLowerCase().includes(q)
        );
      });
    }
    return reservations.filter((r) => {
      if (!q) return true;
      return (
        String(r.id || '').toLowerCase().includes(q) ||
        String(r.name || '').toLowerCase().includes(q) ||
        String(r.date || '').toLowerCase().includes(q)
      );
    });
  }, [reportType, orders, products, reservations, auditLogs, searchTerm]);

  const handleExportCsv = () => {
    let headers;
    let csvRows;
    if (reportType === 'sales' || reportType === 'invoices') {
      headers = ['Invoice #', 'Order ID', 'Customer', 'Date', 'Subtotal USD', 'VAT 10%', 'Total USD', 'Total KHR', 'Payment', 'Status'];
      csvRows = rows.map((r) => [r.invoiceNumber, r.id, r.customer, r.date, r.subtotal, r.vat, r.total, r.khr, r.payment, r.status]);
    } else if (reportType === 'menu') {
      headers = ['ID', 'Dish', 'Category', 'Price USD', 'Stock', 'Availability'];
      csvRows = rows.map((p) => [p.id, p.name, p.category, p.price, p.stock, p.availability || 'Available']);
    } else if (reportType === 'audit') {
      headers = ['Timestamp', 'Action', 'Entity', 'Reference', 'Actor', 'Details'];
      csvRows = rows.map((l) => [l.created_at, l.action, l.entity, l.entity_id, l.actor, l.details]);
    } else {
      headers = ['Ref', 'Guest', 'Email', 'Date', 'Time', 'Guests', 'Zone', 'Status'];
      csvRows = rows.map((r) => [r.id, r.name, r.email, r.date, r.time, r.guests, r.zone || 'walnut-table', r.status]);
    }

    const csv = [headers, ...csvRows]
      .map((line) => line.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yeak-${reportType}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showFeedback(`Exported ${rows.length} ${reportType} rows to CSV.`);
  };

  if (loading) {
    return <Loader text="Preparing YEAK financial & hospitality reports..." />;
  }

  const totalVat = Number((totalRevenue * 0.1).toFixed(2));
  const totalKhr = Math.round(totalRevenue * KHR_RATE);
  const paidOrdersCount = orders.filter((o) => String(o.paymentStatus || '').toLowerCase() === 'paid').length;
  const totalCoversBooked = reservations.filter((r) => r.status !== 'Cancelled').reduce((s, r) => s + Number(r.guests || 0), 0);

  return (
    <div className="admin-page-content space-y-6">
      {/* Executive Financial & Operations Banner */}
      <section className="nh-admin-banner !block !p-0 overflow-hidden">
        <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="nh-admin-banner__eyebrow">YEAK Financial &amp; Operations</span>
            <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1E9', fontStyle: 'normal' }}>
              Hospitality Reports &amp; <em style={{ color: '#D4B57C' }}>Tax Invoices</em>
            </h1>
            <p className="max-w-xl">
              Live MongoDB sales ledger, Cambodian VAT 10% tax receipts in USD &amp; KHR, kitchen stock, and reservation analytics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSendTelegramSummary}
              disabled={tgSending}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[#F5F1E9] text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-2 cursor-pointer"
            >
              <i className="fab fa-telegram-plane text-[#D4B57C] text-xs" /> {tgSending ? 'Sending…' : 'Send Brief to Telegram'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-5 py-2.5 rounded-full bg-[#B69A70] hover:bg-[#D4B57C] text-[#141312] text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-2 border-0 cursor-pointer shadow-sm"
            >
              <i className="fa fa-download text-[11px]" /> Export CSV
            </button>
          </div>
        </div>
        <div className="px-6 sm:px-7 py-3 bg-black/25 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Gross Ledger</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">${totalRevenue.toFixed(2)} <span className="text-[11px] font-normal text-stone-400">(៛{totalKhr.toLocaleString()})</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">VAT 10% Portion</span>
            <span className="text-sm font-bold text-[#D4B57C] tabular-nums">${totalVat.toFixed(2)}</span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Paid Receipts</span>
            <span className="text-sm font-bold text-emerald-300 tabular-nums">{paidOrdersCount} <span className="text-[11px] font-normal text-stone-400">of {orders.length} orders</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Booked Covers</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{totalCoversBooked} <span className="text-[11px] font-normal text-stone-400">across {reservations.length} tables</span></span>
          </div>
        </div>
      </section>

      {feedback && (
        <div className="alert alert-success">
          <i className="fa fa-check-circle" /> {feedback}
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="admin-content-card" style={{ padding: 18 }}>
          <span className="text-[10.5px] uppercase tracking-wider text-stone-500 font-bold block">Total Revenue (USD)</span>
          <strong className="text-2xl font-serif text-stone-900 block mt-1">${totalRevenue.toFixed(2)}</strong>
          <span className="text-xs text-[#8B7352]">៛ {Math.round(totalRevenue * KHR_RATE).toLocaleString()} KHR</span>
        </div>
        <div className="admin-content-card" style={{ padding: 18 }}>
          <span className="text-[10.5px] uppercase tracking-wider text-stone-500 font-bold block">Kitchen Orders</span>
          <strong className="text-2xl font-serif text-stone-900 block mt-1">{orders.length}</strong>
          <span className="text-xs text-stone-500">{orders.filter((o) => o.orderStatus === 'Delivered').length} delivered</span>
        </div>
        <div className="admin-content-card" style={{ padding: 18 }}>
          <span className="text-[10.5px] uppercase tracking-wider text-stone-500 font-bold block">Menu Dishes</span>
          <strong className="text-2xl font-serif text-stone-900 block mt-1">{products.length}</strong>
          <span className="text-xs text-stone-500">{products.filter((p) => Number(p.stock || 0) <= 5).length} low stock</span>
        </div>
        <div className="admin-content-card" style={{ padding: 18 }}>
          <span className="text-[10.5px] uppercase tracking-wider text-stone-500 font-bold block">Table Bookings</span>
          <strong className="text-2xl font-serif text-stone-900 block mt-1">{reservations.length}</strong>
          <span className="text-xs text-stone-500">{reservations.reduce((s, r) => s + Number(r.guests || 0), 0)} total covers</span>
        </div>
      </div>

      {/* Main Report Card */}
      <div className="admin-content-card">
        <div className="admin-table-toolbar" style={{ justifyContent: 'space-between' }}>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'sales', label: 'Sales Ledger' },
              { id: 'invoices', label: 'Tax Invoices' },
              { id: 'menu', label: 'Menu & Stock' },
              { id: 'reservations', label: 'Reservations' },
              { id: 'audit', label: `Audit Trail (${auditLogs.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setReportType(tab.id); setSearchTerm(''); }}
                className={`nh-admin-action ${reportType === tab.id ? 'nh-admin-action--dark' : 'nh-admin-action--ghost'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="admin-search-box" style={{ minWidth: 240 }}>
            <i className="fa fa-search text-stone-400" />
            <input
              type="text"
              placeholder="Filter report rows..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="admin-table-wrapper">
          {(reportType === 'sales' || reportType === 'invoices') && (
            <table>
              <thead>
                <tr>
                  <th>{reportType === 'invoices' ? 'Invoice #' : 'Order ID'}</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Subtotal</th>
                  <th>VAT (10%)</th>
                  <th>Total (USD / KHR)</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-8 text-stone-500">No orders found.</td></tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <strong>{reportType === 'invoices' ? r.invoiceNumber : r.id}</strong>
                      </td>
                      <td>
                        <div className="font-semibold text-stone-900">{r.customer}</div>
                        <div className="text-xs text-stone-500">{r.payment}</div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{r.date}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>${r.subtotal.toFixed(2)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>${r.vat.toFixed(2)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <strong>${r.total.toFixed(2)}</strong>
                        <div className="text-[11px] text-stone-500">៛ {r.khr.toLocaleString()}</div>
                      </td>
                      <td>
                        <span className={`admin-status-badge ${r.status === 'Delivered' ? 'badge-success' : 'badge-warning'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="nh-admin-action nh-admin-action--dark"
                          onClick={() => { setSelectedOrder(r.raw); setIsInvoiceOpen(true); }}
                        >
                          <i className="fa fa-print" /> Print
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {reportType === 'menu' && (
            <table>
              <thead>
                <tr>
                  <th>Dish</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <img src={p.image} alt="" className="w-10 h-10 rounded-full object-cover border border-stone-200" />
                        <div>
                          <div className="font-semibold text-stone-900">{p.name}</div>
                          {p.nameKh && <div className="text-xs text-[#8B7352]">{p.nameKh}</div>}
                        </div>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td style={{ whiteSpace: 'nowrap' }}><strong>${Number(p.price || 0).toFixed(2)}</strong></td>
                    <td><strong>{p.stock}</strong></td>
                    <td>
                      <span className={`admin-status-badge ${Number(p.stock || 0) > 5 ? 'badge-success' : 'badge-warning'}`}>
                        {Number(p.stock || 0) <= 0 ? 'Sold Out' : Number(p.stock || 0) <= 5 ? 'Low Stock' : 'Available'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'reservations' && (
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Guest</th>
                  <th>Date &amp; Time</th>
                  <th>Guests</th>
                  <th>Dining Zone</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: 'nowrap' }}><strong>{r.id}</strong></td>
                    <td>
                      <div className="font-semibold text-stone-900">{r.name}</div>
                      <div className="text-xs text-stone-500">{r.email}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{r.date} · {r.time}</td>
                    <td><strong>{r.guests}</strong></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{r.zone || 'walnut-table'}</td>
                    <td>
                      <span className={`admin-status-badge ${r.status === 'Confirmed' || r.status === 'Seated' ? 'badge-success' : 'badge-warning'}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'audit' && (
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action</th>
                  <th>Reference</th>
                  <th>Actor</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-stone-500 text-sm">
                      No audit events recorded yet. Actions on orders, reservations, and settings appear here automatically.
                    </td>
                  </tr>
                ) : (
                  rows.map((l, idx) => (
                    <tr key={l.id || idx}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12, color: '#57534e' }}>
                        {String(l.created_at || '').replace('T', ' ').slice(0, 19)}
                      </td>
                      <td>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FAF6EE] border border-[#E7DCC7] text-[#7A5E35] text-[10.5px] font-bold font-mono">
                          {l.action}
                        </span>
                      </td>
                      <td className="font-mono font-bold text-xs text-[#151513] whitespace-nowrap">{l.entity_id || '—'}</td>
                      <td className="text-xs text-stone-600 whitespace-nowrap">{l.actor || 'system'}</td>
                      <td className="text-xs text-stone-700">{l.details || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <FormalInvoiceModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        order={selectedOrder}
      />
    </div>
  );
}

export default Reports;
