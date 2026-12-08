import React from 'react';
import { Check, Flame, Truck, PackageCheck, XCircle, Utensils } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const STEP_INDEX = {
  Pending: 0,
  Confirmed: 0,
  Preparing: 1,
  'Ready for Pickup': 2,
  'Out for Delivery': 2,
  Delivered: 3,
};

function OrderProgressTracker({ status = 'Pending', fulfilment = 'delivery', live = false }) {
  const { isKhmer } = useLanguage();
  const isCancelled = String(status).toLowerCase() === 'cancelled';
  const currentIdx = STEP_INDEX[status] ?? 0;
  const isPickup = fulfilment === 'pickup' || status === 'Ready for Pickup';

  const steps = [
    {
      label: isKhmer ? 'បានទទួល' : 'Confirmed',
      sub: isKhmer ? 'ផ្ទះបាយទទួល' : 'Ticket received',
      icon: Utensils,
    },
    {
      label: isKhmer ? 'កំពុងចម្អិន' : 'Preparing',
      sub: isKhmer ? 'មេចុងភៅកំពុងធ្វើ' : 'Kitchen firing',
      icon: Flame,
    },
    {
      label: isPickup
        ? (isKhmer ? 'រួចរាល់សម្រាប់ទទួល' : 'Ready for Pickup')
        : (isKhmer ? 'កំពុងដឹកជញ្ជូន' : 'Out for Delivery'),
      sub: isPickup
        ? (isKhmer ? 'នៅបញ្ជរ YEAK' : 'At YEAK counter')
        : (isKhmer ? 'អ្នកដឹកជញ្ជូនកំពុងមក' : 'Courier en route'),
      icon: Truck,
    },
    {
      label: isKhmer ? 'បានដឹកជញ្ជូនរួច' : 'Delivered',
      sub: isKhmer ? 'សូមអញ្ជើញពិសា' : 'Enjoy your meal',
      icon: PackageCheck,
    },
  ];

  if (isCancelled) {
    return (
      <div className="nh-tracker nh-tracker--cancelled">
        <XCircle size={18} />
        <span>{isKhmer ? 'ការកុម្ម៉ង់នេះត្រូវបានបោះបង់' : 'This order has been cancelled'}</span>
      </div>
    );
  }

  return (
    <div className="nh-tracker" role="region" aria-label="Order progress">
      <div className="nh-tracker__head">
        <span className="nh-tracker__status">
          {live && currentIdx < 3 && <span className="nh-tracker__pulse" />}
          {isKhmer ? 'ស្ថានភាពផ្ទាល់៖ ' : 'Live Status: '}
          <strong>{status}</strong>
        </span>
        {live && currentIdx < 3 && (
          <span className="nh-tracker__sync">
            {isKhmer ? 'ធ្វើបច្ចុប្បន្នភាពស្វ័យប្រវត្តិរៀងរាល់ ១០ វិនាទី' : 'Auto-syncs every 10s'}
          </span>
        )}
      </div>

      <div className="nh-tracker__steps">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const done = idx < currentIdx || (idx === 3 && currentIdx === 3);
          const active = idx === currentIdx && currentIdx < 3;
          return (
            <div
              key={step.label}
              className={`nh-tracker__step ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}`}
            >
              <div className="nh-tracker__node">
                {done ? <Check size={14} /> : <Icon size={14} />}
              </div>
              <div className="nh-tracker__copy">
                <span className="nh-tracker__title">{step.label}</span>
                <span className="nh-tracker__sub">{step.sub}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default OrderProgressTracker;
