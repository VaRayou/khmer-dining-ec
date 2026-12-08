import React, { useState, useEffect, useMemo } from 'react';
import { orderService } from '../../services/orderService';
import { reservationService } from '../../services/reservationService';
import { userService } from '../../services/userService';
import Loader from '../../components/common/Loader';

function ManageCustomers() {
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [selectedGuest, setSelectedGuest] = useState(null);

  useEffect(() => {
    let alive = true;
    const loadGuests = async () => {
      try {
        const [orders, reservations, users] = await Promise.all([
          orderService.getOrders().catch(() => []),
          reservationService.getReservations().catch(() => []),
          userService.getUsers().catch(() => []),
        ]);

        const byEmail = new Map();
        const ensure = (email, name, phone) => {
          const key = (email || name || 'guest').toLowerCase().trim();
          if (!byEmail.has(key)) {
            byEmail.set(key, {
              id: key,
              name: name || 'Guest',
              email: email || '—',
              phone: phone || '—',
              orderCount: 0,
              reservationCount: 0,
              lifetimeSpent: 0,
              lastVisit: '',
              orders: [],
              reservations: [],
            });
          }
          const g = byEmail.get(key);
          if (name && g.name === 'Guest') g.name = name;
          if (phone && g.phone === '—') g.phone = phone;
          return g;
        };

        (Array.isArray(users) ? users : [])
          .filter((u) => (u.role || 'customer').toLowerCase() === 'customer')
          .forEach((u) => ensure(u.email, u.name || u.full_name, u.phone));

        (Array.isArray(orders) ? orders : []).forEach((o) => {
          const g = ensure(o.customerEmail, o.customerName, o.customerPhone);
          g.orderCount += 1;
          g.lifetimeSpent += Number(o.total || 0);
          g.orders.push(o);
          if (o.date && (!g.lastVisit || o.date > g.lastVisit)) g.lastVisit = o.date;
        });

        (Array.isArray(reservations) ? reservations : []).forEach((r) => {
          const g = ensure(r.email, r.name, r.phone);
          g.reservationCount += 1;
          g.reservations.push(r);
          if (r.date && (!g.lastVisit || r.date > g.lastVisit)) g.lastVisit = r.date;
        });

        const list = Array.from(byEmail.values())
          .map((g) => ({
            ...g,
            tier: g.lifetimeSpent >= 100 || g.orderCount >= 2 ? 'VIP' : g.orderCount + g.reservationCount >= 1 ? 'Regular' : 'New',
          }))
          .sort((a, b) => b.lifetimeSpent - a.lifetimeSpent);

        if (alive) setGuests(list);
      } finally {
        if (alive) setLoading(false);
      }
    };
    loadGuests();
    return () => { alive = false; };
  }, []);

  const filteredGuests = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return guests.filter((g) => {
      const matchQ =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.email.toLowerCase().includes(q) ||
        g.phone.toLowerCase().includes(q);
      const matchTier = tierFilter === 'ALL' || g.tier === tierFilter;
      return matchQ && matchTier;
    });
  }, [guests, searchTerm, tierFilter]);

  if (loading) {
    return <Loader text="Loading YEAK Guest Directory..." />;
  }

  const totalSpend = guests.reduce((s, g) => s + g.lifetimeSpent, 0);
  const vipCount = guests.filter((g) => g.tier === 'VIP').length;
  const totalBookings = guests.reduce((s, g) => s + g.reservationCount, 0);

  const topGuests = guests.slice(0, 3);
  const maxSpend = Math.max(...topGuests.map((g) => g.lifetimeSpent || 1), 1);

  return (
    <div className="admin-page-content space-y-6">
      {/* Executive Hospitality CRM Banner */}
      <section className="nh-admin-banner !block !p-0 overflow-hidden">
        <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="nh-admin-banner__eyebrow">YEAK Hospitality CRM</span>
            <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1E9', fontStyle: 'normal' }}>
              Guest Directory &amp; <em style={{ color: '#D4B57C' }}>Dining Profiles</em>
            </h1>
            <p className="max-w-xl">
              Unified guest intelligence aggregated live from MongoDB orders, table reservations, and registered diner accounts.
            </p>
          </div>
        </div>
        <div className="px-6 sm:px-7 py-3 bg-black/25 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Total Guests</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{guests.length} <span className="text-[11px] font-normal text-stone-400">profiles</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">VIP Diners</span>
            <span className="text-sm font-bold text-[#D4B57C] tabular-nums">{vipCount} <span className="text-[11px] font-normal text-stone-400">high-value</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Lifetime Spend</span>
            <span className="text-sm font-bold text-emerald-300 tabular-nums">${totalSpend.toFixed(2)}</span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Table Bookings</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{totalBookings} <span className="text-[11px] font-normal text-stone-400">reservations</span></span>
          </div>
        </div>
      </section>

      {/* Top Guests Spotlight */}
      {topGuests.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topGuests.map((g, idx) => (
            <div
              key={g.id}
              onClick={() => setSelectedGuest(g)}
              className="bg-white rounded-2xl p-5 border border-[#E7E0D3] hover:border-[#B69A70] shadow-sm transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#151513] text-[#D4B57C] flex items-center justify-center font-serif italic font-bold text-base shrink-0">
                    {g.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#151513] truncate">{g.name}</div>
                    <div className="text-xs text-stone-500 truncate">{g.email}</div>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                  idx === 0 ? 'bg-[#151513] text-[#D4B57C]' : 'bg-[#FAF6EE] text-[#7A5E35] border border-[#E7DCC7]'
                }`}>
                  #{idx + 1} · {g.tier}
                </span>
              </div>
              <div className="mt-4">
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="text-stone-500">{g.orderCount} orders · {g.reservationCount} bookings</span>
                  <span className="font-mono font-bold text-sm text-[#151513] tabular-nums">${g.lifetimeSpent.toFixed(2)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#F3EFE6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#B69A70]"
                    style={{ width: `${Math.max(12, Math.round((g.lifetimeSpent / maxSpend) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Directory Card */}
      <div className="bg-white rounded-2xl p-6 border border-[#E7E0D3] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL', label: 'All Guests' },
              { id: 'VIP', label: 'VIP' },
              { id: 'Regular', label: 'Regular' },
              { id: 'New', label: 'New' },
            ].map((t) => {
              const active = tierFilter === t.id;
              const count = t.id === 'ALL' ? guests.length : guests.filter((g) => g.tier === t.id).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTierFilter(t.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                    active
                      ? 'bg-[#151513] text-[#F5F1E9] border-[#151513]'
                      : 'bg-[#FAF8F4] text-stone-600 border-[#E7E0D3] hover:border-[#B69A70]'
                  }`}
                >
                  {t.label} <span className={`ml-1 tabular-nums ${active ? 'text-[#D4B57C]' : 'text-stone-400'}`}>{count}</span>
                </button>
              );
            })}
          </div>
          <div className="admin-search-box" style={{ width: 280 }}>
            <i className="fa fa-search text-stone-400 text-xs" />
            <input
              type="text"
              placeholder="Search guest name, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="admin-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Guest</th>
                <th>Phone</th>
                <th>Tier</th>
                <th>Orders</th>
                <th>Reservations</th>
                <th>Lifetime Spend</th>
                <th>Last Activity</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-stone-500">
                    No matching guests found.
                  </td>
                </tr>
              ) : (
                filteredGuests.map((g) => (
                  <tr key={g.id}>
                    <td>
                      <div className="font-semibold text-stone-900">{g.name}</div>
                      <div className="text-xs text-stone-500">{g.email}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{g.phone}</td>
                    <td>
                      <span
                        className={`admin-status-badge ${
                          g.tier === 'VIP'
                            ? 'badge-warning'
                            : g.tier === 'Regular'
                              ? 'badge-success'
                              : 'badge-secondary'
                        }`}
                      >
                        {g.tier}
                      </span>
                    </td>
                    <td><strong>{g.orderCount}</strong></td>
                    <td><strong>{g.reservationCount}</strong></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <strong>${g.lifetimeSpent.toFixed(2)}</strong>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', color: '#78716c', fontSize: 13 }}>
                      {g.lastVisit || '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="nh-admin-action nh-admin-action--ghost"
                        onClick={() => setSelectedGuest(g)}
                      >
                        <i className="fa fa-eye" /> Profile
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Guest Detail Modal */}
      {selectedGuest && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedGuest(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#e7e0d3] shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-stone-100 pb-3">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#8B7352] font-bold">
                  {selectedGuest.tier} Guest Profile
                </span>
                <h3 className="text-2xl font-serif m-0 text-stone-900">{selectedGuest.name}</h3>
                <p className="text-xs text-stone-500 m-0">
                  {selectedGuest.email} · {selectedGuest.phone}
                </p>
              </div>
              <button
                type="button"
                className="nh-admin-action nh-admin-action--ghost"
                onClick={() => setSelectedGuest(null)}
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-[#faf8f4] border border-[#ebe5d8]">
                <span className="text-[10px] uppercase text-stone-500 block">Orders</span>
                <strong className="text-lg text-stone-900">{selectedGuest.orderCount}</strong>
              </div>
              <div className="p-3 rounded-xl bg-[#faf8f4] border border-[#ebe5d8]">
                <span className="text-[10px] uppercase text-stone-500 block">Bookings</span>
                <strong className="text-lg text-stone-900">{selectedGuest.reservationCount}</strong>
              </div>
              <div className="p-3 rounded-xl bg-[#faf8f4] border border-[#ebe5d8]">
                <span className="text-[10px] uppercase text-stone-500 block">Total Spend</span>
                <strong className="text-lg text-[#8B7352]">${selectedGuest.lifetimeSpent.toFixed(2)}</strong>
              </div>
            </div>

            {selectedGuest.orders.length > 0 && (
              <div>
                <h4 className="text-xs uppercase tracking-wider text-stone-500 mb-2">Recent Orders</h4>
                <div className="space-y-2">
                  {selectedGuest.orders.slice(0, 4).map((o) => (
                    <div key={o.id} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                      <span><strong>{o.id}</strong> · {o.date}</span>
                      <span><strong>${Number(o.total || 0).toFixed(2)}</strong> ({o.orderStatus})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedGuest.reservations.length > 0 && (
              <div>
                <h4 className="text-xs uppercase tracking-wider text-stone-500 mb-2">Table Reservations</h4>
                <div className="space-y-2">
                  {selectedGuest.reservations.slice(0, 4).map((r) => (
                    <div key={r.id} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                      <span><strong>{r.id}</strong> · {r.date} at {r.time}</span>
                      <span>{r.guests} guests ({r.status})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageCustomers;
