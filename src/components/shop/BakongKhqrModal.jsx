import React, { useEffect, useRef, useState } from 'react';
import { X, CheckCircle2, Clock, ShieldCheck, Copy, Check, RefreshCw, AlertCircle, Smartphone } from 'lucide-react';
import { paymentService } from '../../services/paymentService';

const KHR_RATE = 4100;

function BakongKhqrModal({ open, amountUsd, reference, customerName, loading, onClose, onConfirmPaid }) {
  const [currency, setCurrency] = useState('USD');
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [copied, setCopied] = useState(false);
  const [khqrData, setKhqrData] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [genError, setGenError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [pollStatus, setPollStatus] = useState('PENDING');
  const confirmedRef = useRef(false);

  const khrAmount = Math.round(Number(amountUsd || 0) * KHR_RATE);
  const chargeAmount = currency === 'USD' ? Number(Number(amountUsd || 0).toFixed(2)) : khrAmount;

  // Lock page scroll & allow Escape to close when idle
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading && !verifying) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, loading, verifying, onClose]);

  // Generate real EMVCo KHQR from Django backend whenever modal opens or currency changes
  useEffect(() => {
    if (!open || !reference) return undefined;
    let alive = true;
    confirmedRef.current = false;
    setGenerating(true);
    setGenError('');
    setStatusNote('');
    setPollStatus('PENDING');
    setSecondsLeft(300);

    paymentService
      .generateKhqr({ orderId: reference, amount: chargeAmount, currency })
      .then((data) => {
        if (!alive) return;
        setKhqrData(data);
      })
      .catch(() => {
        if (!alive) return;
        setGenError('Could not reach the Bakong KHQR server on port 8000.');
        setKhqrData(null);
      })
      .finally(() => {
        if (alive) setGenerating(false);
      });

    return () => { alive = false; };
  }, [open, reference, currency, chargeAmount]);

  // Countdown timer
  useEffect(() => {
    if (!open) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [open, reference, currency]);

  // Auto-poll Bakong payment verification every 3.5s while open
  useEffect(() => {
    const md5 = khqrData?.md5 || khqrData?.md5_hash;
    if (!open || !md5 || secondsLeft === 0) return undefined;
    let alive = true;

    const poll = setInterval(async () => {
      if (confirmedRef.current) return;
      try {
        const res = await paymentService.checkKhqrStatus(md5);
        const st = String(res?.status || '').toUpperCase();
        if (!alive) return;
        if (st === 'PAID') {
          confirmedRef.current = true;
          setPollStatus('PAID');
          clearInterval(poll);
          setTimeout(() => onConfirmPaid(), 600);
        }
      } catch {
        // Silent retry on poll
      }
    }, 3500);

    return () => {
      alive = false;
      clearInterval(poll);
    };
  }, [open, khqrData, secondsLeft, onConfirmPaid]);

  if (!open) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const qrImgSrc = khqrData?.qr_image || khqrData?.qr_image_base64 || '';
  const md5 = khqrData?.md5 || khqrData?.md5_hash || '';

  const copyRef = () => {
    navigator.clipboard?.writeText(reference).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleManualConfirm = async () => {
    if (confirmedRef.current) return;
    setVerifying(true);
    setStatusNote('');
    try {
      if (md5) {
        const res = await paymentService.checkKhqrStatus(md5);
        const st = String(res?.status || '').toUpperCase();
        if (st === 'PAID') {
          await paymentService.verifyKhqr({ orderId: reference, md5 }).catch(() => {});
          confirmedRef.current = true;
          setPollStatus('PAID');
          onConfirmPaid();
          return;
        }
        setStatusNote('Transfer not detected yet. Complete the payment in your banking app — confirmation updates automatically.');
      }
    } catch {
      setStatusNote('Could not verify payment right now. Please try again in a moment.');
    } finally {
      setVerifying(false);
    }
  };

  const handleRetry = () => {
    setGenerating(true);
    setGenError('');
    paymentService
      .generateKhqr({ orderId: reference, amount: chargeAmount, currency })
      .then((data) => setKhqrData(data))
      .catch(() => setGenError('Could not reach the Bakong KHQR server on port 8000.'))
      .finally(() => setGenerating(false));
  };

  return (
    <div
      className="nh-khqr-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="khqr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading && !verifying) onClose();
      }}
    >
      <div className="nh-khqr-modal">
        {/* Clean luxury top bar (keeps close button separate from the KHQR card) */}
        <div className="nh-khqr-head">
          <div className="nh-khqr-head__brand">
            <img src="/img/yeak-logo.png" alt="YEAK" />
            <div>
              <strong id="khqr-modal-title">Bakong KHQR Checkout</strong>
              <span>National Bank of Cambodia · Instant Settlement</span>
            </div>
          </div>
          <button
            type="button"
            className="nh-khqr-close"
            onClick={onClose}
            disabled={loading || verifying}
            aria-label="Close KHQR payment"
          >
            <X size={16} />
          </button>
        </div>

        <div className="nh-khqr-grid">
          {/* LEFT: Authentic NBC Bakong KHQR Card */}
          <div className="nh-khqr-card">
            <div className="nh-khqr-card__top">
              <span className="nh-khqr-card__brand">KHQR</span>
              <span className="nh-khqr-card__nbc">NBC Bakong</span>
            </div>

            <div className="nh-khqr-card__body">
              <div className="nh-khqr-card__merchant">
                <strong>YEAK Dining · Rayou Va</strong>
                <span>rayou_va@bkrt · Phnom Penh</span>
              </div>

              <div className="nh-khqr-card__amount-row">
                <div>
                  <div className="nh-khqr-card__price">
                    {currency === 'USD'
                      ? `$${Number(amountUsd).toFixed(2)}`
                      : `${khrAmount.toLocaleString()} ៛`}
                  </div>
                  <div className="nh-khqr-card__equiv">
                    {currency === 'USD'
                      ? `≈ ${khrAmount.toLocaleString()} KHR`
                      : `≈ $${Number(amountUsd).toFixed(2)} USD`}
                  </div>
                </div>
                <div className="nh-khqr-curr" role="group" aria-label="Currency">
                  <button
                    type="button"
                    className={currency === 'USD' ? 'is-on' : ''}
                    onClick={() => setCurrency('USD')}
                    disabled={generating}
                  >
                    USD
                  </button>
                  <button
                    type="button"
                    className={currency === 'KHR' ? 'is-on' : ''}
                    onClick={() => setCurrency('KHR')}
                    disabled={generating}
                  >
                    KHR
                  </button>
                </div>
              </div>

              <div className="nh-khqr-card__divider" />

              <div className="nh-khqr-qr-wrap">
                {generating ? (
                  <div className="nh-khqr-loading">
                    <RefreshCw size={22} className="nh-spin" />
                    <span>Generating KHQR…</span>
                  </div>
                ) : genError ? (
                  <div className="nh-khqr-err">
                    <AlertCircle size={22} />
                    <span>{genError}</span>
                    <button type="button" onClick={handleRetry}>Retry</button>
                  </div>
                ) : qrImgSrc ? (
                  <>
                    <img
                      src={qrImgSrc}
                      alt="Scannable Bakong KHQR code for YEAK Dining"
                      className="nh-khqr-qr"
                    />
                    <div className="nh-khqr-qr-badge" aria-hidden="true">
                      {currency === 'USD' ? '$' : '៛'}
                    </div>
                  </>
                ) : null}
              </div>

              <div className="nh-khqr-banks">
                <span>ABA</span>
                <span>ACLEDA</span>
                <span>Wing</span>
                <span>Bakong</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Luxury Payment Details & Actions */}
          <div className="nh-khqr-meta">
            <div className={`nh-khqr-status ${pollStatus === 'PAID' ? 'is-paid' : ''}`}>
              <span className="nh-khqr-status__dot" aria-hidden="true" />
              <span>
                {pollStatus === 'PAID' ? 'Payment Verified · Dispatching to Kitchen' : 'Awaiting Bakong Transfer'}
              </span>
            </div>

            <div className="nh-khqr-details">
              <div>
                <span>Order Reference</span>
                <button type="button" className="nh-khqr-copy" onClick={copyRef}>
                  {copied ? <Check size={12} /> : <Copy size={12} />} {reference}
                </button>
              </div>
              <div>
                <span>Guest</span>
                <b>{customerName || 'Guest'}</b>
              </div>
              <div>
                <span>Time Remaining</span>
                <b style={{ color: secondsLeft < 60 ? '#f2a178' : 'var(--nh-gold-bright)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={12} /> {mins}:{secs}
                </b>
              </div>
            </div>

            <p className="nh-khqr-hint">
              <Smartphone size={14} style={{ flexShrink: 0, color: 'var(--nh-gold-bright)' }} />
              <span>Open ABA, ACLEDA, Wing, or Bakong and scan the QR code. This window confirms automatically once paid.</span>
            </p>

            {statusNote && (
              <div className="nh-khqr-note" role="status">
                {statusNote}
              </div>
            )}

            <div className="nh-khqr-actions">
              <button
                type="button"
                className="nh-btn nh-btn--gold nh-btn--block"
                onClick={handleManualConfirm}
                disabled={loading || verifying || generating || secondsLeft === 0}
              >
                <CheckCircle2 size={15} />{' '}
                {loading || verifying ? 'Checking Bakong NBC…' : 'Check Payment Status'}
              </button>
              <button
                type="button"
                className="nh-btn nh-btn--ghost nh-btn--block"
                onClick={onClose}
                disabled={loading || verifying}
              >
                Change payment method
              </button>
            </div>

            <div className="nh-khqr-secure">
              <ShieldCheck size={13} /> Encrypted NBC EMVCo KHQR · YEAK Dining
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BakongKhqrModal;
