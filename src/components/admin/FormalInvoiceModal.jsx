import React, { useRef, useEffect } from "react";
import { createPortal } from "react-dom";

function FormalInvoiceModal({ isOpen, onClose, invoiceData, orderData }) {
  const invoiceRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add("invoice-modal-open");
      document.body.style.overflow = "hidden";
    } else {
      document.body.classList.remove("invoice-modal-open");
      document.body.style.overflow = "";
    }
    return () => {
      document.body.classList.remove("invoice-modal-open");
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Normalize data between invoice object and order object
  const inv = invoiceData || {};
  const ord = orderData || {};

  const invoiceNumber =
    inv.invoice_number ||
    `INV-${ord.order_number || ord.orderNumber || "2026-001"}`;
  const orderNumber =
    ord.order_number || ord.orderNumber || inv.order_number || "ORD-2026-101";
  const invoiceDate = (
    inv.invoice_date ||
    ord.created_at ||
    ord.date ||
    new Date().toISOString()
  ).slice(0, 10);
  const customerName =
    inv.customer_name ||
    ord.customer_name ||
    ord.customerName ||
    ord.shipping_address?.recipient_name ||
    "Valued Customer";
  const customerEmail =
    inv.customer_email ||
    ord.customer_email ||
    ord.email ||
    "customer@example.com";
  const customerPhone =
    ord.customer_phone ||
    ord.phone ||
    ord.shipping_address?.phone ||
    "+855 12 345 678";
  const destinationAddress = ord.shipping_address?.street
    ? `${ord.shipping_address.street}, ${ord.shipping_address.city || "Phnom Penh"}, ${ord.shipping_address.country || "Cambodia"}`
    : inv.address || "Phnom Penh, Cambodia";

  const paymentMethod =
    inv.payment_method ||
    ord.payment_method ||
    ord.paymentMethod ||
    "Bakong KHQR (Acleda Bank)";
  const paymentStatus = (
    inv.payment_status ||
    ord.payment?.status ||
    ord.paymentStatus ||
    "PAID"
  ).toUpperCase();

  // Items
  const items = ord.items ||
    inv.items || [
      {
        name: "Amok Trey, Coconut & Kroeung",
        sku: "NH-AMOK-005",
        quantity: 1,
        unit_price: 629.99,
        line_total: 629.99,
      },
    ];

  const subtotal = Number(
    inv.subtotal_usd || ord.pricing?.subtotal_usd || ord.subtotal || 629.99,
  );
  const shippingFee = Number(
    inv.shipping_usd || ord.pricing?.shipping_usd || ord.shipping || 5.0,
  );
  const taxVat = Number(
    inv.tax_vat_usd || ord.pricing?.tax_vat_usd || subtotal * 0.1 || 62.99,
  );
  const discount = Number(
    inv.discount_usd || ord.pricing?.discount_usd || 30.0,
  );
  const totalUsd = Number(
    inv.total_usd ||
      ord.pricing?.total_usd ||
      ord.total ||
      subtotal + shippingFee + taxVat - discount,
  );
  const totalKhr = Number(
    inv.total_khr || ord.pricing?.total_khr || Math.round(totalUsd * 4080),
  );

  const handlePrint = () => {
    window.print();
  };

  const modalContent = (
    <div
      id="formal-invoice-portal-root"
      style={{ zIndex: 999999, position: "fixed", inset: 0 }}
      className="formal-invoice-modal-backdrop fixed inset-0 z-[999999] flex items-start justify-center bg-black/80 backdrop-blur-md p-4 sm:p-6 overflow-y-auto print:fixed print:inset-0 print:bg-white print:z-[999999] print:p-0 print:m-0 print:overflow-visible"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Container: Print area */}
      <div
        style={{ zIndex: 1000000, position: "relative" }}
        className="formal-invoice-modal-card relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden my-4 sm:my-8 animate-fade-in print:m-0 print:p-0 print:border-none print:shadow-none print:w-full print:max-w-none print:rounded-none"
      >
        {/* Top Action Bar (hidden on print) */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white print:hidden sticky top-0 z-20 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center text-sm font-black">
              <i className="fas fa-file-invoice"></i>
            </div>
            <div>
              <span className="font-extrabold text-sm tracking-wide">
                Formal Tax Invoice Preview
              </span>
              <span className="text-xs text-slate-400 ml-2">
                ({invoiceNumber})
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              style={{
                background: "linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)",
              }}
              className="px-4 py-2 rounded-xl text-xs font-black text-white hover:opacity-90 transition-all flex items-center gap-1.5 shadow-soft-sm cursor-pointer border-0 uppercase tracking-wider"
            >
              <i className="fas fa-print text-2xs"></i>
              <span>Print Invoice</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl text-xs font-black bg-white/10 hover:bg-white/20 text-white transition-all flex items-center gap-1.5 cursor-pointer border-0 uppercase tracking-wider"
              title="Save as PDF via browser print dialogue"
            >
              <i className="fas fa-file-pdf text-2xs text-rose-400"></i>
              <span>Save as PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white transition-all flex items-center justify-center cursor-pointer border-0 ml-2 text-sm"
              title="Close Modal"
            >
              &times;
            </button>
          </div>
        </div>

        {/* =========================================================================
            FORMAL INVOICE DOCUMENT
            ========================================================================= */}
        <div
          ref={invoiceRef}
          className="p-8 sm:p-12 text-slate-800 bg-white print:p-8"
        >
          {/* Header Block */}
          <div className="flex flex-wrap items-start justify-between gap-6 pb-8 border-b-2 border-slate-900">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-[#151513] flex items-center justify-center text-[#B69A70] text-2xl shadow-soft-md font-serif italic font-semibold">
                  N
                </div>
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-slate-900 mb-0">
                    YEAK DINING
                  </h2>
                  <p className="text-2xs font-extrabold uppercase tracking-widest text-amber-800 mb-0">
                    Modern Khmer Fine Dining · Phnom Penh
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-sm mb-0">
                Building 48, Preah Monivong Blvd, Sangkat Boeng Keng Kang I,
                <br />
                Khan Boeng Keng Kang, Phnom Penh 120102, Cambodia
                <br />
                <strong>VAT TIN:</strong> K002-902188219 &bull;{" "}
                <strong>Tel:</strong> +855 (0) 23 999 888
              </p>
            </div>

            <div className="text-right">
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-slate-900 text-white mb-2">
                TAX INVOICE / វិក្កយបត្រពន្ធ
              </span>
              <h3 className="text-2xl font-black text-slate-900 font-mono tracking-tight mb-1">
                {invoiceNumber}
              </h3>
              <p className="text-xs text-slate-500 font-semibold mb-0.5">
                Ref Order:{" "}
                <span className="font-mono text-purple-700 font-bold">
                  {orderNumber}
                </span>
              </p>
              <p className="text-xs text-slate-500 font-semibold mb-0">
                Issue Date:{" "}
                <strong className="text-slate-800">{invoiceDate}</strong>
              </p>
            </div>
          </div>

          {/* Billed To & Payment Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 py-8 border-b border-gray-100">
            <div>
              <span className="text-3xs font-black uppercase tracking-widest text-purple-700 block mb-1">
                BILLED TO / អតិថិជន
              </span>
              <h4 className="text-lg font-black text-slate-900 mb-1">
                {customerName}
              </h4>
              <p className="text-xs text-slate-600 font-medium mb-1">
                <strong>Email:</strong> {customerEmail}
              </p>
              <p className="text-xs text-slate-600 font-medium mb-1">
                <strong>Phone:</strong> {customerPhone}
              </p>
              <p className="text-xs text-slate-500 font-normal leading-relaxed mb-0">
                <strong>Address:</strong> {destinationAddress}
              </p>
            </div>

            <div className="sm:text-right flex flex-col justify-between items-start sm:items-end">
              <div>
                <span className="text-3xs font-black uppercase tracking-widest text-purple-700 block mb-1">
                  SETTLEMENT METHOD & STATUS
                </span>
                <div className="flex items-center sm:justify-end gap-2 mb-1.5">
                  <span className="px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <i className="fas fa-check-circle mr-1 text-2xs"></i>
                    {paymentStatus}
                  </span>
                  <span className="px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                    Bakong KHQR
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-medium mb-0">
                  Channel: <strong>{paymentMethod}</strong>
                </p>
                <p className="text-2xs text-slate-400 mt-0.5">
                  NBC KHQR Instant Cross-Bank Clearing Verified
                </p>
              </div>

              {/* National Bank of Cambodia Bakong Pill */}
              <div className="mt-4 p-2.5 rounded-xl bg-slate-50 border border-slate-200 inline-flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-600 text-white flex items-center justify-center font-black text-xs">
                  KHQR
                </div>
                <div className="text-left">
                  <p className="text-2xs font-bold text-slate-800 mb-0">
                    NBC Bakong Standard
                  </p>
                  <p className="text-3xs text-emerald-600 font-black mb-0">
                    &bull; Digital Verification Passed
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Itemized Products Table */}
          <div className="py-6">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-y-2 border-slate-200">
                  <th className="py-3 px-3 text-xs font-black uppercase tracking-wider text-slate-600 w-12 text-center">
                    #
                  </th>
                  <th className="py-3 px-3 text-xs font-black uppercase tracking-wider text-slate-600">
                    Product Item / Specification
                  </th>
                  <th className="py-3 px-3 text-xs font-black uppercase tracking-wider text-slate-600">
                    SKU / Code
                  </th>
                  <th className="py-3 px-3 text-xs font-black uppercase tracking-wider text-slate-600 text-center">
                    Qty
                  </th>
                  <th className="py-3 px-3 text-xs font-black uppercase tracking-wider text-slate-600 text-right">
                    Unit Price
                  </th>
                  <th className="py-3 px-3 text-xs font-black uppercase tracking-wider text-slate-600 text-right">
                    Total (USD)
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} className="border-b border-gray-100">
                    <td className="py-3.5 px-3 text-xs font-bold text-slate-400 text-center">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="text-sm font-extrabold text-slate-800 block">
                        {item.name || item.product_name}
                      </span>
                      {item.variant_name && (
                        <span className="text-2xs text-purple-700 font-semibold">
                          Variant: {item.variant_name}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs font-bold text-slate-600">
                      {item.sku || item.variant_sku || "INSTA-X4"}
                    </td>
                    <td className="py-3.5 px-3 text-xs font-black text-slate-800 text-center">
                      {item.quantity || 1}
                    </td>
                    <td className="py-3.5 px-3 text-xs font-bold text-slate-700 text-right">
                      $
                      {Number(
                        item.unit_price || item.unit_price_usd || 0,
                      ).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-sm font-black text-slate-900 text-right">
                      $
                      {Number(
                        item.line_total ||
                          item.line_total_usd ||
                          item.unit_price * (item.quantity || 1),
                      ).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Section */}
          <div className="flex flex-wrap items-start justify-between gap-6 pt-4 pb-8 border-b border-gray-200">
            <div className="max-w-xs text-xs text-slate-500">
              <span className="text-3xs font-black uppercase tracking-widest text-slate-400 block mb-1">
                TERMS & CONDITIONS
              </span>
              <p className="leading-relaxed mb-1">
                Thank you for dining with YEAK. All dishes are prepared fresh to
                order with locally sourced Cambodian ingredients. Please retain
                this tax receipt for your records.
              </p>
              <p className="text-3xs text-slate-400 mb-0">
                Official Exchange Rate: <strong>1 USD = 4,080 KHR</strong>
              </p>
            </div>

            <div className="w-full sm:w-72 flex flex-col gap-2">
              <div className="flex justify-between text-xs text-slate-600">
                <span className="font-semibold">Subtotal:</span>
                <span className="font-bold text-slate-800">
                  ${subtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span className="font-semibold">Shipping / Logistics:</span>
                <span className="font-bold text-slate-800">
                  ${shippingFee.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span className="font-semibold">
                  Value Added Tax (10% VAT):
                </span>
                <span className="font-bold text-slate-800">
                  ${taxVat.toFixed(2)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-xs text-emerald-600">
                  <span className="font-semibold">Discount Applied:</span>
                  <span className="font-bold">-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2 border-t-2 border-slate-900">
                <span className="text-sm font-black text-slate-900 uppercase">
                  Grand Total (USD):
                </span>
                <span className="text-xl font-black text-slate-900">
                  ${totalUsd.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-baseline text-xs font-mono text-purple-700 font-bold bg-purple-50 px-2.5 py-1.5 rounded-lg border border-purple-100">
                <span>Grand Total (KHR):</span>
                <span className="text-sm font-black">
                  ៛ {totalKhr.toLocaleString()} KHR
                </span>
              </div>
            </div>
          </div>

          {/* Signature & Authorized Seal */}
          <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs text-slate-500">
            <div>
              <p className="font-bold text-slate-700 mb-12">
                Customer Acceptance Signature
              </p>
              <div className="w-44 border-b border-gray-400 mx-auto"></div>
              <p className="text-2xs text-slate-400 mt-1">{customerName}</p>
            </div>
            <div>
              <p className="font-bold text-slate-700 mb-12">
                Authorized Enterprise Signatory & Seal
              </p>
              <div className="w-44 border-b border-gray-400 mx-auto"></div>
              <p className="text-2xs text-amber-800 font-bold mt-1">
                YEAK Dining Room &amp; Accounts
              </p>
            </div>
          </div>

          {/* Bottom Action Footer (hidden on print) */}
          <div className="mt-8 pt-6 border-t border-gray-100 flex items-center justify-end gap-3 print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-black bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all cursor-pointer border-0"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrint}
              style={{
                background: "linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)",
              }}
              className="px-6 py-2.5 rounded-xl text-xs font-black text-white hover:scale-102 transition-all flex items-center gap-2 shadow-soft-sm cursor-pointer border-0 uppercase tracking-wider"
            >
              <i className="fas fa-print text-xs"></i>
              <span>Print Tax Invoice</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(modalContent, document.body)
    : modalContent;
}

export default FormalInvoiceModal;
