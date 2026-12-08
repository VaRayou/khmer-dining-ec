import React, { useState, useEffect, useMemo } from 'react';
import { orderService, ORDER_STATUSES } from '../../services/orderService';
import DataTable from '../../components/admin/DataTable';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import FormalInvoiceModal from '../../components/admin/FormalInvoiceModal';

function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState('board'); // 'board' | 'table'
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // View Details Modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Formal Invoice Modal
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  const loadOrders = async () => {
    try {
      const data = await orderService.getOrders();
      setOrders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    const poll = setInterval(loadOrders, 15000);
    return () => clearInterval(poll);
  }, []);

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleOpenDetails = (order) => {
    setSelectedOrder(order);
    setIsDetailsModalOpen(true);
  };

  const handleOpenInvoice = (order) => {
    setSelectedInvoiceOrder(order);
    setIsInvoiceModalOpen(true);
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await orderService.updateOrderStatus(orderId, newStatus);
      showFeedback(`Order ${orderId} status changed to "${newStatus}"!`);
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder((prev) => ({ ...prev, orderStatus: newStatus }));
      }
      await loadOrders();
    } catch (err) {
      console.error(err);
      showFeedback('Failed to update order status.', 'danger');
    }
  };

  const getOrderStatusBadge = (status) => {
    switch (status) {
      case 'Delivered':
        return <span className="admin-status-badge badge-success">Delivered</span>;
      case 'Confirmed':
      case 'Ready for Pickup':
      case 'Out for Delivery':
        return <span className="admin-status-badge badge-info">{status}</span>;
      case 'Preparing':
        return <span className="admin-status-badge badge-warning">Preparing</span>;
      case 'Cancelled':
        return <span className="admin-status-badge badge-danger">Cancelled</span>;
      case 'Pending':
      default:
        return <span className="admin-status-badge badge-secondary">{status || 'Pending'}</span>;
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = statusFilter === 'All' || o.orderStatus === statusFilter;
      const matchesSearch =
        !searchTerm.trim() ||
        o.id.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        o.customerName.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        o.customerEmail.toLowerCase().includes(searchTerm.toLowerCase().trim());
      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, searchTerm]);

  const columns = [
    {
      key: 'id',
      label: 'Order ID',
      render: (o) => (
        <strong style={{ whiteSpace: 'nowrap', fontSize: '13px', fontWeight: 700, color: '#151513', fontVariantNumeric: 'tabular-nums' }}>
          {o.id}
        </strong>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (o) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '150px' }}>
          <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#151513' }}>{o.customerName}</span>
          <span style={{ fontSize: '12px', color: '#78716c' }}>{o.customerEmail}</span>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Date',
      render: (o) => <span style={{ whiteSpace: 'nowrap', fontSize: '13px', color: '#57534e' }}>{o.date}</span>,
    },
    {
      key: 'total',
      label: 'Total',
      render: (o) => (
        <strong style={{ whiteSpace: 'nowrap', fontSize: '14px', color: '#151513', fontVariantNumeric: 'tabular-nums' }}>
          ${Number(o.total).toFixed(2)}
        </strong>
      ),
    },
    {
      key: 'paymentStatus',
      label: 'Payment',
      render: (o) => (
        <span className={`admin-status-badge ${o.paymentStatus === 'Paid' ? 'badge-success' : 'badge-warning'}`}>
          {o.paymentStatus} · {o.paymentMethod}
        </span>
      ),
    },
    {
      key: 'orderStatus',
      label: 'Status',
      render: (o) => (
        <select
          value={o.orderStatus}
          onChange={(e) => handleUpdateStatus(o.id, e.target.value)}
          className="form-control admin-status-select"
          aria-label={`Order status for ${o.id}`}
        >
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (o) => (
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', whiteSpace: 'nowrap' }}>
          <button
            type="button"
            className="nh-admin-action nh-admin-action--dark"
            onClick={() => handleOpenInvoice(o)}
            title="Print formal tax invoice"
          >
            <i className="fa fa-print" /> Invoice
          </button>
          <button
            type="button"
            className="nh-admin-action nh-admin-action--ghost"
            onClick={() => handleOpenDetails(o)}
          >
            <i className="fa fa-eye" /> Details
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return <Loader text="Loading orders..." />;
  }

  const validOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
  const totalRevenue = validOrders.reduce((s, o) => s + Number(o.total || 0), 0);
  const activeQueue = orders.filter((o) => ['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery'].includes(o.orderStatus)).length;
  const paidCount = validOrders.filter((o) => String(o.paymentStatus || '').toLowerCase() === 'paid').length;
  const deliveredCount = orders.filter((o) => o.orderStatus === 'Delivered').length;

  return (
    <div className="admin-page-content space-y-6">
      {/* Executive Kitchen Dispatch Banner */}
      <section className="nh-admin-banner !block !p-0 overflow-hidden">
        <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-[0.16em]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Dispatch · 15s Sync
              </span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">
                YEAK Kitchen Operations
              </span>
            </div>
            <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1E9', fontStyle: 'normal' }}>
              Kitchen Orders &amp; <em style={{ color: '#D4B57C' }}>Tax Invoices</em>
            </h1>
            <p className="max-w-xl">
              Track live preparation tickets, verify NBC Bakong KHQR payments, and generate formal Cambodian tax receipts.
            </p>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[#F5F1E9] text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-2 cursor-pointer"
          >
            <i className="fas fa-sync-alt text-[#D4B57C] text-[11px]" /> Refresh Queue
          </button>
        </div>
        <div className="px-6 sm:px-7 py-3 bg-black/25 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Order Volume</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">${totalRevenue.toFixed(2)} <span className="text-[11px] font-normal text-stone-400">({orders.length} tickets)</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Active Kitchen</span>
            <span className="text-sm font-bold text-amber-300 tabular-nums">{activeQueue} <span className="text-[11px] font-normal text-stone-400">in progress</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Settled / Paid</span>
            <span className="text-sm font-bold text-emerald-300 tabular-nums">{paidCount} <span className="text-[11px] font-normal text-stone-400">of {validOrders.length} valid</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Delivered</span>
            <span className="text-sm font-bold text-[#D4B57C] tabular-nums">{deliveredCount} <span className="text-[11px] font-normal text-stone-400">completed</span></span>
          </div>
        </div>
      </section>

      {feedback && (
        <div className={`alert alert-${feedback.type}`}>
          <i className="fa fa-check-circle"></i> {feedback.text}
        </div>
      )}

      {/* Interactive Stage Filter Pills + Board/Table Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['All', ...ORDER_STATUSES].map((st) => {
            const active = statusFilter === st;
            const count = st === 'All' ? orders.length : orders.filter((o) => o.orderStatus === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => { setStatusFilter(st); setCurrentPage(1); }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                  active
                    ? 'bg-[#151513] text-[#F5F1E9] border-[#151513] shadow-sm'
                    : 'bg-white text-stone-600 border-[#E7E0D3] hover:border-[#B69A70] hover:text-[#151513]'
                }`}
              >
                {st} <span className={`ml-1 tabular-nums ${active ? 'text-[#D4B57C]' : 'text-stone-400'}`}>{count}</span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex p-1 rounded-xl bg-white border border-[#E7E0D3] shadow-sm">
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border-0 cursor-pointer transition-all ${
              viewMode === 'board' ? 'bg-[#151513] text-[#F5F1E9]' : 'bg-transparent text-stone-600'
            }`}
          >
            <i className="fas fa-columns mr-1.5" />Kitchen Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border-0 cursor-pointer transition-all ${
              viewMode === 'table' ? 'bg-[#151513] text-[#F5F1E9]' : 'bg-transparent text-stone-600'
            }`}
          >
            <i className="fas fa-table mr-1.5" />Table
          </button>
        </div>
      </div>

      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              key: 'incoming',
              title: 'Incoming & Confirmed',
              dot: '#D97706',
              statuses: ['Pending', 'Confirmed'],
              nextStatus: () => 'Preparing',
              nextLabel: 'Start Preparing →',
            },
            {
              key: 'preparing',
              title: 'Preparing in Kitchen',
              dot: '#EA580C',
              statuses: ['Preparing'],
              nextStatus: (o) => (o.fulfilment === 'pickup' ? 'Ready for Pickup' : 'Out for Delivery'),
              nextLabel: 'Ready / Dispatch →',
            },
            {
              key: 'dispatch',
              title: 'Ready / Out for Delivery',
              dot: '#2563EB',
              statuses: ['Ready for Pickup', 'Out for Delivery'],
              nextStatus: () => 'Delivered',
              nextLabel: 'Mark Delivered ✓',
            },
            {
              key: 'done',
              title: 'Delivered',
              dot: '#15803D',
              statuses: ['Delivered'],
              nextStatus: null,
              nextLabel: null,
            },
          ].map((col) => {
            const colOrders = filteredOrders.filter((o) => col.statuses.includes(o.orderStatus));
            return (
              <div key={col.key} className="bg-white rounded-2xl border border-[#E7E0D3] shadow-sm flex flex-col overflow-hidden">
                <div className="px-4 py-3.5 bg-[#FAF8F4] border-b border-[#EFEAE0] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col.dot }} />
                    <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#151513] m-0">
                      {col.title}
                    </h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-[#E7E0D3] text-[11px] font-bold text-[#151513] tabular-nums">
                    {colOrders.length}
                  </span>
                </div>

                <div className="p-3 space-y-3 flex-1 min-h-[220px]">
                  {colOrders.length === 0 ? (
                    <div className="h-full flex items-center justify-center py-10 text-xs text-stone-400 italic">
                      No tickets in this stage
                    </div>
                  ) : (
                    colOrders.map((o) => (
                      <div
                        key={o.id}
                        className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E0D3] hover:border-[#B69A70] transition-all space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-mono font-bold text-xs text-[#151513]">{o.id}</div>
                            <div className="font-semibold text-sm text-[#151513] leading-tight mt-0.5">{o.customerName}</div>
                          </div>
                          <span className="font-mono font-extrabold text-sm text-[#151513] tabular-nums">
                            ${Number(o.total || 0).toFixed(2)}
                          </span>
                        </div>

                        <div className="text-[11.5px] text-stone-600 line-clamp-2">
                          {o.items?.length
                            ? o.items.map((it) => `${it.quantity || 1}× ${it.name}`).join(', ')
                            : 'YEAK Tasting Order'}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            o.paymentStatus === 'Paid'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}>
                            {o.paymentStatus} · {o.paymentMethod}
                          </span>
                          <span className="text-[10.5px] text-stone-500 capitalize">
                            {o.fulfilment || 'delivery'}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-[#EAE2D3] flex items-center gap-1.5">
                          {col.nextStatus ? (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(o.id, col.nextStatus(o))}
                              className="nh-admin-action nh-admin-action--dark flex-1 justify-center"
                              style={{ height: 30, fontSize: 11.5 }}
                            >
                              {col.nextLabel}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenInvoice(o)}
                              className="nh-admin-action nh-admin-action--dark flex-1 justify-center"
                              style={{ height: 30, fontSize: 11.5 }}
                            >
                              <i className="fa fa-print text-[10px]" /> Invoice
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenDetails(o)}
                            className="nh-admin-action nh-admin-action--ghost px-2.5"
                            style={{ height: 30, fontSize: 11.5 }}
                            title="Order details"
                          >
                            <i className="fa fa-eye" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredOrders}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search by Order ID, customer name or email..."
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredOrders.length}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Order Details Modal */}
      <Modal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        title={`Order Details: ${selectedOrder?.id}`}
        size="lg"
      >
        {selectedOrder && (
          <div>
            <div className="row" style={{ marginBottom: '20px' }}>
              <div className="col-sm-6">
                <h5>Customer Information</h5>
                <p style={{ margin: '4px 0' }}>
                  <strong>Name:</strong> {selectedOrder.customerName}
                </p>
                <p style={{ margin: '4px 0' }}>
                  <strong>Email:</strong> {selectedOrder.customerEmail}
                </p>
                <p style={{ margin: '4px 0' }}>
                  <strong>Phone:</strong> {selectedOrder.customerPhone || 'N/A'}
                </p>
                <p style={{ margin: '4px 0' }}>
                  <strong>Shipping Address:</strong> {selectedOrder.shippingAddress}
                </p>
              </div>

              <div className="col-sm-6">
                <h5>Order Summary</h5>
                <p style={{ margin: '4px 0' }}>
                  <strong>Date:</strong> {selectedOrder.date}
                </p>
                <p style={{ margin: '4px 0' }}>
                  <strong>Payment Mode:</strong> {selectedOrder.paymentMethod}
                </p>
                <p style={{ margin: '4px 0' }}>
                  <strong>Payment Status:</strong> {selectedOrder.paymentStatus}
                </p>
                <div style={{ marginTop: '10px' }}>
                  <strong>Order Status: </strong>
                  {getOrderStatusBadge(selectedOrder.orderStatus)}
                </div>
              </div>
            </div>

            <h5>Ordered Items</h5>
            <div className="table-responsive">
              <table className="table table-bordered">
                <thead>
                  <tr style={{ background: '#f9f9f9' }}>
                    <th>Product</th>
                    <th>Unit Price</th>
                    <th>Qty</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items &&
                    selectedOrder.items.map((item, index) => (
                      <tr key={index}>
                        <td style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={item.image || '/user/images/home/product1.jpg'}
                            alt={item.name}
                            style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/user/images/home/product1.jpg';
                            }}
                          />
                          <span>{item.name}</span>
                        </td>
                        <td>${Number(item.price).toFixed(2)}</td>
                        <td>{item.quantity}</td>
                        <td>${(item.price * item.quantity).toFixed(2)}</td>
                      </tr>
                    ))}
                  <tr>
                    <td colSpan="3" className="text-right">
                      <strong>Shipping Fee:</strong>
                    </td>
                    <td>${Number(selectedOrder.shippingFee || 0).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td colSpan="3" className="text-right">
                      <strong>Grand Total:</strong>
                    </td>
                    <td>
                      <strong className="text-orange">${Number(selectedOrder.total).toFixed(2)}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '20px' }}>
              <button
                type="button"
                style={{
                  background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
                onClick={() => {
                  setIsDetailsModalOpen(false);
                  handleOpenInvoice(selectedOrder);
                }}
              >
                <i className="fa fa-print"></i> Print Formal Invoice
              </button>
              <Button type="button" variant="default" onClick={() => setIsDetailsModalOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Formal Tax Invoice Modal */}
      <FormalInvoiceModal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        orderData={selectedInvoiceOrder}
        invoiceData={selectedInvoiceOrder?.invoice}
      />
    </div>
  );
}

export default ManageOrders;

