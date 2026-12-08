import React, { useEffect, useMemo, useState } from 'react';
import { reservationService, RESERVATION_STATUSES } from '../../services/reservationService';
import DataTable from '../../components/admin/DataTable';
import Loader from '../../components/common/Loader';

const EXPERIENCE_LABELS = {
  tasting: '8-Course Tasting Menu',
  pairing: 'Tasting + Wine Pairing',
  alacarte: 'À la Carte',
};

function ManageReservations() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    try {
      const data = await reservationService.getReservations();
      setReservations(data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const poll = setInterval(loadData, 15000);
    return () => clearInterval(poll);
  }, []);

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3200);
  };

  const handleStatusChange = async (id, nextStatus) => {
    await reservationService.updateReservationStatus(id, nextStatus);
    showFeedback(`Reservation ${id} updated to "${nextStatus}".`);
    await loadData();
  };

  const handleDelete = async (id) => {
    await reservationService.deleteReservation(id);
    showFeedback(`Reservation ${id} removed.`);
    await loadData();
  };

  const filtered = useMemo(() => {
    return reservations.filter((r) => {
      const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        String(r.id).toLowerCase().includes(q) ||
        String(r.name || '').toLowerCase().includes(q) ||
        String(r.email || '').toLowerCase().includes(q) ||
        String(r.phone || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [reservations, statusFilter, searchTerm]);

  const columns = [
    {
      key: 'id',
      label: 'Reference',
      width: '120px',
      render: (r) => <strong className="font-mono text-slate-800">{r.id}</strong>,
    },
    {
      key: 'guest',
      label: 'Guest',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900 text-sm">{r.name}</div>
          <div className="text-xs text-slate-500">{r.email} · {r.phone}</div>
        </div>
      ),
    },
    {
      key: 'schedule',
      label: 'Date & Time',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-800 text-sm">{r.date}</div>
          <div className="text-xs text-slate-500">{r.time} · {r.guests} {Number(r.guests) === 1 ? 'guest' : 'guests'}</div>
        </div>
      ),
    },
    {
      key: 'experience',
      label: 'Experience',
      render: (r) => (
        <div>
          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 text-xs font-semibold">
            {EXPERIENCE_LABELS[r.experience] || r.experience || 'Tasting Menu'}
          </span>
          {r.notes && <div className="text-xs text-slate-500 mt-1 max-w-xs truncate" title={r.notes}>{r.notes}</div>}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <select
          value={r.status || 'Requested'}
          onChange={(e) => handleStatusChange(r.id, e.target.value)}
          className="form-control admin-status-select"
        >
          {RESERVATION_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '90px',
      render: (r) => (
        <button
          type="button"
          className="nh-admin-action bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white px-3"
          onClick={() => handleDelete(r.id)}
          title="Remove reservation"
        >
          <i className="fa fa-trash text-[11px]" />
        </button>
      ),
    },
  ];

  if (loading) return <Loader text="Loading table reservations..." />;

  const activeBookings = reservations.filter((r) => r.status !== 'Cancelled');
  const totalCovers = activeBookings.reduce((s, r) => s + Number(r.guests || 0), 0);
  const confirmedCount = reservations.filter((r) => ['Confirmed', 'Seated'].includes(r.status)).length;
  const totalSeats = 44;
  const occupancyPct = Math.min(100, Math.round((totalCovers / totalSeats) * 100));

  const zones = [
    { id: 'walnut-table', label: 'The Walnut Table', desc: 'Chef’s circular tasting centerpiece', capacity: 18, accent: '#B69A70' },
    { id: 'mekong-terrace', label: 'Mekong Terrace', desc: 'Open-air riverside candlelight', capacity: 14, accent: '#2D6A4F' },
    { id: 'angkor-salon', label: 'Angkor Private Salon', desc: 'Intimate private dining suite', capacity: 12, accent: '#8B5E3C' },
  ].map((z, idx) => {
    const booked = activeBookings.reduce((sum, r) => {
      const rz = (r.seatingZone || r.zone || '').toLowerCase();
      return (rz === z.id || (!rz && idx === 0)) ? sum + Number(r.guests || 0) : sum;
    }, 0);
    return { ...z, booked, pct: Math.min(100, Math.round((booked / z.capacity) * 100)) };
  });

  return (
    <div className="admin-page-content space-y-6">
      {/* Executive Host Desk Banner */}
      <section className="nh-admin-banner !block !p-0 overflow-hidden">
        <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-[0.16em]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Host Desk · Live Sync
              </span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">
                YEAK Evening Service
              </span>
            </div>
            <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1E9', fontStyle: 'normal' }}>
              Table <em style={{ color: '#D4B57C' }}>Reservations &amp; Seating</em>
            </h1>
            <p className="max-w-xl">
              Manage evening bookings, dining room zone occupancy, wine pairing preferences, and dietary notes.
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[#F5F1E9] text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-2 cursor-pointer"
          >
            <i className="fas fa-sync-alt text-[#D4B57C] text-[11px]" /> Refresh Floor
          </button>
        </div>
        <div className="px-6 sm:px-7 py-3 bg-black/25 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Total Bookings</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{reservations.length} <span className="text-[11px] font-normal text-stone-400">tables</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Active Covers</span>
            <span className="text-sm font-bold text-[#D4B57C] tabular-nums">{totalCovers} <span className="text-[11px] font-normal text-stone-400">guests</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Confirmed / Seated</span>
            <span className="text-sm font-bold text-emerald-300 tabular-nums">{confirmedCount} <span className="text-[11px] font-normal text-stone-400">ready</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Room Occupancy</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{occupancyPct}% <span className="text-[11px] font-normal text-stone-400">of {totalSeats} seats</span></span>
          </div>
        </div>
      </section>

      {/* 3-Zone Floor Capacity Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {zones.map((z) => (
          <div key={z.id} className="bg-white rounded-2xl p-5 border border-[#E7E0D3] shadow-sm">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <h3 className="text-sm font-bold text-[#151513] m-0">{z.label}</h3>
                <p className="text-xs text-stone-500 m-0 mt-0.5">{z.desc}</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FAF6EE] border border-[#E7DCC7] text-[#7A5E35] text-[11px] font-bold tabular-nums shrink-0">
                {z.booked}/{z.capacity}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#F3EFE6] overflow-hidden mt-3">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.max(z.booked > 0 ? 10 : 0, z.pct)}%`, backgroundColor: z.accent }}
              />
            </div>
          </div>
        ))}
      </section>

      {feedback && (
        <div className={`alert alert-${feedback.type}`}>
          <i className="fa fa-check-circle" /> {feedback.text}
        </div>
      )}

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...RESERVATION_STATUSES].map((st) => {
          const active = statusFilter === st;
          const count = st === 'All' ? reservations.length : reservations.filter((r) => r.status === st).length;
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

      <DataTable
        columns={columns}
        data={filtered}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search by reference, guest name, email, or phone..."
        currentPage={currentPage}
        pageSize={8}
        totalItems={filtered.length}
        onPageChange={setCurrentPage}
        emptyMessage="No table reservations match your filter."
      />
    </div>
  );
}

export default ManageReservations;
