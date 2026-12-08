import React, { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import FormalInvoiceModal from '../../components/admin/FormalInvoiceModal';

function ManageFulfillment() {
  const [activeTab, setActiveTab] = useState('shipments'); // 'shipments' | 'returns' | 'invoices'
  const [orders, setOrders] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Formal Invoice Modal state
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  const loadData = async () => {
    try {
      const [fullRes, invRes] = await Promise.allSettled([
        api.get('/orders/fulfillment-view/'),
        api.get('/orders/invoices/'),
      ]);

      if (fullRes.status === 'fulfilled' && fullRes.value.data?.success) {
        setOrders(fullRes.value.data.data || []);
      }
      if (invRes.status === 'fulfilled' && invRes.value.data?.success) {
        setInvoices(invRes.value.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load fulfillment data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openInvoiceForOrder = (order) => {
    setSelectedOrder(order);
    setSelectedInvoice(order.invoice || null);
    setIsInvoiceModalOpen(true);
  };

  const openInvoiceDirect = (invoice) => {
    setSelectedInvoice(invoice);
    const matchedOrder = orders.find((o) => o.order_number === invoice.order_number);
    setSelectedOrder(matchedOrder || null);
    setIsInvoiceModalOpen(true);
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch =
        (o.order_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (o.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (o.shipment?.tracking_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (o.shipment?.carrier || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === 'ALL' || o.shipment?.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  const filteredReturns = useMemo(() => {
    return orders
      .filter((o) => o.rma)
      .filter((o) => {
        return (
          (o.rma.rma_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (o.rma.product_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (o.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase())
        );
      });
  }, [orders, searchTerm]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      return (
        (inv.invoice_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (inv.order_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (inv.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [invoices, searchTerm]);

  if (loading) {
    return <Loader text="Loading Fulfillment, Shipments & Reverse Logistics..." />;
  }

  return (
    <div className="w-full">
      {/* Top Header Card */}
      <div className="relative flex flex-col min-w-0 mb-6 bg-white border border-gray-100 shadow-soft-xl rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-gray-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tl from-blue-600 to-cyan-400 text-white flex items-center justify-center text-xl shadow-soft-sm flex-shrink-0">
              <i className="fas fa-truck-fast"></i>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-2xl font-black text-slate-800 tracking-tight mb-0">
                  Fulfillment, Shipments & Reverse Logistics
                </h4>
                <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                  Live Dispatch
                </span>
              </div>
              <p className="text-sm font-medium text-slate-400 mb-0">
                End-to-end shipment telemetry, DHL/FedEx parcel tracking, RMA repairs, and formal VAT invoices
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="http://127.0.0.1:8000/api/orders/fulfillment-view/"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 transition-all flex items-center gap-1.5"
            >
              <i className="fas fa-code text-2xs text-slate-500"></i>
              <span>API JSON</span>
            </a>
          </div>
        </div>

        {/* 4-Stage Fulfillment Pipeline Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-black text-sm">
              1
            </div>
            <div>
              <span className="text-3xs uppercase font-extrabold text-slate-400 block">Stage 1</span>
              <span className="text-sm font-black text-slate-800">Warehouse Dispatched</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-sm">
              2
            </div>
            <div>
              <span className="text-3xs uppercase font-extrabold text-slate-400 block">Stage 2</span>
              <span className="text-sm font-black text-slate-800">In Transit (Hub)</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-black text-sm">
              3
            </div>
            <div>
              <span className="text-3xs uppercase font-extrabold text-slate-400 block">Stage 3</span>
              <span className="text-sm font-black text-slate-800">Out for Delivery</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-sm">
              4
            </div>
            <div>
              <span className="text-3xs uppercase font-extrabold text-slate-400 block">Stage 4</span>
              <span className="text-sm font-black text-slate-800">Delivered & Signed</span>
            </div>
          </div>
        </div>

        {/* Tab Switcher & Search Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-6 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setActiveTab('shipments'); setSearchTerm(''); }}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border-0 cursor-pointer ${
                activeTab === 'shipments'
                  ? 'bg-slate-900 text-white shadow-soft-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <i className="fas fa-shipping-fast mr-1.5 text-2xs"></i>
              Live Shipments ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('returns'); setSearchTerm(''); }}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border-0 cursor-pointer ${
                activeTab === 'returns'
                  ? 'bg-slate-900 text-white shadow-soft-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <i className="fas fa-undo mr-1.5 text-2xs"></i>
              Returns & Repairs (RMA)
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('invoices'); setSearchTerm(''); }}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border-0 cursor-pointer ${
                activeTab === 'invoices'
                  ? 'bg-slate-900 text-white shadow-soft-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <i className="fas fa-file-invoice-dollar mr-1.5 text-2xs"></i>
              Tax Invoices ({invoices.length})
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                <i className="fas fa-search text-xs"></i>
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search order, tracking, customer..."
                className="text-xs pl-8 pr-3 py-2 w-48 sm:w-64 rounded-xl border border-gray-200 bg-white text-slate-700 outline-none focus:border-orange-500 font-semibold"
              />
            </div>

            {activeTab === 'shipments' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white text-slate-700 font-bold outline-none cursor-pointer"
              >
                <option value="ALL">All Shipment Statuses</option>
                <option value="DISPATCHED">Dispatched</option>
                <option value="IN_TRANSIT">In Transit</option>
                <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                <option value="DELIVERED">Delivered</option>
              </select>
            )}
          </div>
        </div>

        {/* =========================================================================
            TAB 1: LIVE SHIPMENTS TABLE
            ========================================================================= */}
        {activeTab === 'shipments' && (
          <div className="overflow-x-auto w-full mt-5">
            <table className="w-full border-collapse text-left min-w-[950px]">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-gray-200">
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 rounded-l-xl">Order & Tracking Number</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Carrier Service</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Recipient & City</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Fulfillment Status</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Latest Milestone</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center rounded-r-xl">Formal Invoice</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No shipments found.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord, idx) => {
                    const ship = ord.shipment || {};
                    return (
                      <tr key={ord.id || ord._id || idx} className="border-b border-gray-100 hover:bg-slate-50/60 transition-colors">
                        <td className="py-4 px-4 align-middle">
                          <div className="flex flex-col">
                            <span className="text-sm font-black text-slate-800">{ord.order_number}</span>
                            <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-100 w-fit mt-0.5">
                              {ship.tracking_number || 'TRK-KH-DHL-880191'}
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-middle">
                          <div className="flex flex-col">
                            <span className="text-xs font-extrabold text-slate-800">{ship.carrier || 'DHL Express Cambodia'}</span>
                            <span className="text-2xs text-slate-400">{ship.carrier_service || 'Next Day Priority'}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-middle">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-700">{ord.customer_name}</span>
                            <span className="text-2xs text-slate-400">{ship.destination_city || 'Phnom Penh'}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                          <span className={`text-2xs font-black uppercase tracking-wider px-3 py-1.5 rounded-lg border ${
                            ship.status === 'DELIVERED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : ship.status === 'OUT_FOR_DELIVERY'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}>
                            {ship.status || 'IN_TRANSIT'}
                          </span>
                        </td>

                        <td className="py-4 px-4 align-middle text-xs font-medium text-slate-600 max-w-xs">
                          {ship.history && ship.history.length > 0
                            ? ship.history[ship.history.length - 1].status
                            : 'Dispatched from central fulfillment center'}
                        </td>

                        <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openInvoiceForOrder(ord)}
                            style={{ background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)' }}
                            className="px-3.5 py-1.5 rounded-xl text-2xs font-black text-white hover:scale-102 transition-all shadow-soft-xs cursor-pointer border-0 flex items-center gap-1.5 mx-auto uppercase tracking-wider"
                          >
                            <i className="fas fa-file-invoice text-3xs"></i>
                            <span>View Invoice</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* =========================================================================
            TAB 2: RETURNS & REPAIRS (RMA) TABLE
            ========================================================================= */}
        {activeTab === 'returns' && (
          <div className="overflow-x-auto w-full mt-5">
            <table className="w-full border-collapse text-left min-w-[950px]">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-gray-200">
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 rounded-l-xl">RMA & Order Number</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Product & Reason</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Condition</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Type</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Status</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center rounded-r-xl">Customer</th>
                </tr>
              </thead>
              <tbody>
                {filteredReturns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No RMA returns or repairs recorded.
                    </td>
                  </tr>
                ) : (
                  filteredReturns.map((ord, idx) => {
                    const rma = ord.rma || {};
                    return (
                      <tr key={rma.id || idx} className="border-b border-gray-100 hover:bg-slate-50/60 transition-colors">
                        <td className="py-4 px-4 align-middle">
                          <div className="flex flex-col">
                            <span className="font-mono text-xs font-black text-rose-600">{rma.rma_number}</span>
                            <span className="text-2xs text-slate-400">Order: {ord.order_number}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-middle">
                          <div className="flex flex-col">
                            <span className="text-xs font-extrabold text-slate-800">{rma.product_name}</span>
                            <span className="text-2xs text-slate-500 font-medium">{rma.reason}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-middle text-xs font-semibold text-slate-600">
                          {rma.item_condition || 'Inspection Required'}
                        </td>

                        <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                          <span className="text-2xs font-extrabold uppercase px-2.5 py-1 rounded bg-slate-100 text-slate-700">
                            {rma.type || 'RETURN'}
                          </span>
                        </td>

                        <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                          <span className={`text-2xs font-black uppercase tracking-wider px-3 py-1 rounded-lg border ${
                            rma.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {rma.status}
                          </span>
                        </td>

                        <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                          <span className="text-xs font-bold text-slate-700">{rma.customer_name}</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* =========================================================================
            TAB 3: TAX INVOICES TABLE
            ========================================================================= */}
        {activeTab === 'invoices' && (
          <>
            <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-orange-50 via-amber-50 to-purple-50 border border-orange-200/80 shadow-soft-xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tl from-orange-600 to-amber-400 text-white flex items-center justify-center text-lg shadow-soft-xs flex-shrink-0">
                  <i className="fas fa-file-invoice"></i>
                </div>
                <div>
                  <h6 className="text-sm font-extrabold text-slate-800 mb-0">
                    🖨️ Select Individual Invoice to Print (One-by-One Select):
                  </h6>
                  <p className="text-2xs text-slate-500 font-medium mb-0">
                    Select any tax invoice below to preview and print formal A4 document:
                  </p>
                </div>
              </div>
              <select
                className="px-4 py-2.5 rounded-xl border border-orange-300 bg-white text-xs font-black text-slate-800 shadow-soft-xs focus:ring-2 focus:ring-orange-400 outline-none cursor-pointer"
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  const targetInv = invoices.find((inv) => inv.invoice_number === val || String(inv.id) === val);
                  if (targetInv) openInvoiceDirect(targetInv);
                }}
                defaultValue=""
              >
                <option value="" disabled>-- 🖨️ Select Invoice to Print --</option>
                {invoices.map((inv, idx) => (
                  <option key={inv.id || idx} value={inv.invoice_number || inv.id}>
                    {`${inv.invoice_number} | ${inv.order_number} — ${inv.customer_name} ($${Number(inv.total_usd || 0).toFixed(2)})`}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto w-full mt-5">
              <table className="w-full border-collapse text-left min-w-[950px]">
                <thead>
                  <tr className="bg-slate-50 border-b-2 border-gray-200">
                    <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 rounded-l-xl">Invoice Number</th>
                    <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Customer & Order</th>
                    <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Subtotal & VAT</th>
                    <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Grand Total (USD / KHR)</th>
                    <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Settlement</th>
                    <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center rounded-r-xl">Print Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No invoices recorded.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv, idx) => (
                      <tr key={inv.id || idx} className="border-b border-gray-100 hover:bg-slate-50/60 transition-colors">
                        <td className="py-4 px-4 align-middle">
                          <div className="flex flex-col">
                            <span className="font-mono text-sm font-black text-purple-700">{inv.invoice_number}</span>
                            <span className="text-3xs text-slate-400">{String(inv.invoice_date || '').slice(0, 10)}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-middle">
                          <div className="flex flex-col">
                            <span className="text-xs font-black text-slate-800">{inv.customer_name}</span>
                            <span className="text-2xs text-slate-400 font-mono">Ref: {inv.order_number}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-middle text-center">
                          <div className="flex flex-col items-center">
                            <span className="text-xs font-bold text-slate-700">${Number(inv.subtotal_usd || 0).toFixed(2)}</span>
                            <span className="text-3xs text-slate-400">+${Number(inv.tax_vat_usd || 0).toFixed(2)} VAT</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                          <div className="flex flex-col items-center">
                            <span className="text-sm font-black text-slate-900">${Number(inv.total_usd || 0).toFixed(2)}</span>
                            <span className="text-3xs font-mono text-purple-700 font-bold">
                              ៛ {Number(inv.total_khr || 0).toLocaleString()} KHR
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                          <span className="text-2xs font-black uppercase tracking-wider px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {inv.payment_method || 'Bakong KHQR'}
                          </span>
                        </td>

                        <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openInvoiceDirect(inv)}
                            style={{ background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)' }}
                            className="px-3.5 py-1.5 rounded-xl text-2xs font-black text-white hover:scale-102 transition-all shadow-soft-xs cursor-pointer border-0 flex items-center gap-1.5 mx-auto uppercase tracking-wider"
                          >
                            <i className="fas fa-print text-3xs"></i>
                            <span>Print Invoice</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Formal Invoice Modal */}
      <FormalInvoiceModal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        invoiceData={selectedInvoice}
        orderData={selectedOrder}
      />
    </div>
  );
}

export default ManageFulfillment;
