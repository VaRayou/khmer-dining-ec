import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { productService } from '../../services/productService';
import { orderService, ORDER_STATUSES } from '../../services/orderService';
import { categoryService } from '../../services/categoryService';
import { userService } from '../../services/userService';
import { reservationService } from '../../services/reservationService';
import { settingsService, DEFAULT_SETTINGS } from '../../services/settingsService';
import Loader from '../../components/common/Loader';

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-800 border border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-800 border border-sky-200',
  Preparing: 'bg-orange-50 text-orange-800 border border-orange-200',
  'Ready for Pickup': 'bg-indigo-50 text-indigo-800 border border-indigo-200',
  'Out for Delivery': 'bg-blue-50 text-blue-800 border border-blue-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border border-rose-200',
};

const DINING_ZONES = [
  { id: 'walnut-table', label: 'The Walnut Table', capacity: 18, accent: '#B69A70' },
  { id: 'mekong-terrace', label: 'Mekong Terrace', capacity: 14, accent: '#2D6A4F' },
  { id: 'angkor-salon', label: 'Angkor Private Salon', capacity: 12, accent: '#8B5E3C' },
];

const DONUT_PALETTE = ['#151513', '#B69A70', '#2D6A4F', '#7C6240', '#A89F91', '#D97706'];

function Sparkline({ data = [], color = '#B69A70', id = 'spark' }) {
  const safe = data.length >= 2 ? data : [12, 18, 15, 24, 21, 29];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const span = max - min || 1;
  const w = 120;
  const h = 34;
  const pts = safe.map((v, i) => {
    const x = (i / (safe.length - 1)) * w;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return [x, y];
  });
  const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${w},${h} L0,${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-8 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${id})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.8" fill={color} />
    </svg>
  );
}

function Dashboard() {
  const [dishes, setDishes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [exchangeRate, setExchangeRate] = useState(DEFAULT_SETTINGS.exchangeRate || 4080);
  const [loading, setLoading] = useState(true);

  // Interactive UI controls
  const [chartTab, setChartTab] = useState('revenue'); // 'revenue' | 'courses'
  const [mixTab, setMixTab] = useState('payment'); // 'payment' | 'pipeline'
  const [ticketFilter, setTicketFilter] = useState('all'); // 'all' | 'active' | 'delivered'
  const [hoveredBar, setHoveredBar] = useState(null);
  const [hoveredSlice, setHoveredSlice] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [d, o, c, u, r, s] = await Promise.all([
          productService.getProducts(),
          orderService.getOrders(),
          categoryService.getCategories(),
          userService.getUsers(),
          reservationService.getReservations(),
          settingsService.getSettings().catch(() => null),
        ]);
        if (!alive) return;
        setDishes(d || []);
        setOrders(o || []);
        setCategories(c || []);
        setUsers(u || []);
        setReservations(r || []);
        if (s?.exchangeRate) setExchangeRate(Number(s.exchangeRate) || 4080);
      } catch (err) {
        console.error('Failed to load restaurant dashboard:', err);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const paidRevenue = validOrders
      .filter((o) => String(o.paymentStatus || '').toLowerCase() === 'paid')
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const avgTicket = validOrders.length ? totalRevenue / validOrders.length : 0;
    const activeOrders = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery'].includes(o.orderStatus)
    ).length;
    const completedOrders = orders.filter((o) => o.orderStatus === 'Delivered').length;
    const khqrCount = validOrders.filter((o) =>
      String(o.paymentMethod || '').toLowerCase().includes('khqr') ||
      String(o.paymentMethod || '').toLowerCase().includes('bakong')
    ).length;
    const khqrShare = validOrders.length ? Math.round((khqrCount / validOrders.length) * 100) : 0;
    const paidShare = totalRevenue > 0 ? Math.round((paidRevenue / totalRevenue) * 100) : 0;
    const customers = users.filter((u) => (u.role || 'customer').toLowerCase() === 'customer');
    const activeReservations = reservations.filter((r) => r.status !== 'Cancelled');
    const coversTonight = activeReservations.reduce((sum, r) => sum + (Number(r.guests) || 0), 0);
    const totalCapacity = DINING_ZONES.reduce((sum, z) => sum + z.capacity, 0);
    const occupancyPct = Math.min(100, Math.round((coversTonight / totalCapacity) * 100));
    const avgDishPrice = dishes.length
      ? dishes.reduce((sum, d) => sum + (Number(d.price) || 0), 0) / dishes.length
      : 0;

    return {
      totalRevenue,
      paidRevenue,
      paidShare,
      avgTicket,
      totalOrders: orders.length,
      activeOrders,
      completedOrders,
      khqrShare,
      totalMenuItems: dishes.length,
      avgDishPrice,
      totalCustomers: customers.length || users.length,
      coversTonight,
      totalCapacity,
      occupancyPct,
      bookingCount: activeReservations.length,
    };
  }, [orders, dishes, users, reservations]);

  // Revenue curve points from real orders (chronological)
  const revenueSeries = useMemo(() => {
    const valid = orders.filter((o) => o.orderStatus !== 'Cancelled');
    if (valid.length === 0) {
      return [
        { label: 'No tickets yet', shortLabel: '—', total: 0, guest: '—', payment: '—' },
      ];
    }
    return [...valid]
      .reverse()
      .slice(-8)
      .map((o, idx) => ({
        id: o.id,
        label: o.id || `Order #${idx + 1}`,
        shortLabel: (o.id || `#${idx + 1}`).slice(-3),
        total: Number(o.total) || 0,
        guest: o.customerName || 'Guest',
        payment: o.paymentMethod || 'Order',
        date: o.date || '',
      }));
  }, [orders]);

  // Payment method mix for donut
  const paymentMix = useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      const key = o.paymentMethod || 'Other';
      if (!map[key]) map[key] = { label: key, count: 0, amount: 0 };
      map[key].count += 1;
      map[key].amount += Number(o.total) || 0;
    });
    const list = Object.values(map).sort((a, b) => b.amount - a.amount);
    const total = list.reduce((s, x) => s + x.count, 0) || 1;
    return list.map((item, idx) => ({
      ...item,
      pct: Math.round((item.count / total) * 100),
      color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
    }));
  }, [orders]);

  // Kitchen pipeline mix
  const pipelineMix = useMemo(() => {
    const counts = {};
    ORDER_STATUSES.forEach((s) => { counts[s] = 0; });
    orders.forEach((o) => {
      const s = o.orderStatus || 'Pending';
      counts[s] = (counts[s] || 0) + 1;
    });
    const total = orders.length || 1;
    return ORDER_STATUSES.map((s, idx) => ({
      label: s,
      count: counts[s] || 0,
      pct: Math.round(((counts[s] || 0) / total) * 100),
      color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
    })).filter((x) => x.count > 0);
  }, [orders]);

  // Category / Course performance
  const courseStats = useMemo(() => {
    return categories.map((c) => {
      const matching = dishes.filter((d) => String(d.category).toLowerCase() === String(c.name).toLowerCase());
      const avgPrice = matching.length
        ? matching.reduce((s, d) => s + (Number(d.price) || 0), 0) / matching.length
        : 0;
      return {
        ...c,
        dishCount: matching.length,
        avgPrice,
      };
    }).sort((a, b) => b.dishCount - a.dishCount);
  }, [categories, dishes]);

  // Dining zone occupancy
  const zoneOccupancy = useMemo(() => {
    const active = reservations.filter((r) => r.status !== 'Cancelled');
    return DINING_ZONES.map((z, idx) => {
      const seats = active.reduce((sum, r) => {
        const zone = (r.seatingZone || r.zone || '').toLowerCase();
        const matches = zone === z.id || (!zone && idx === 0);
        return matches ? sum + (Number(r.guests) || 0) : sum;
      }, 0);
      return {
        ...z,
        booked: seats,
        pct: Math.min(100, Math.round((seats / z.capacity) * 100)),
      };
    });
  }, [reservations]);

  // Top dishes
  const bestSellers = useMemo(() => {
    const dishMap = new Map(dishes.map((d) => [d.name, d]));
    const sold = {};
    orders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const key = it.name || String(it.productId);
        if (!sold[key]) {
          const match = dishMap.get(key);
          sold[key] = {
            name: key,
            qty: 0,
            revenue: 0,
            price: Number(it.price || match?.price) || 0,
            image: match?.image || '/img/menu/khmer-01.jpg',
            category: match?.category || 'Signature',
          };
        }
        const q = Number(it.quantity) || 1;
        sold[key].qty += q;
        sold[key].revenue += (Number(it.price) || 0) * q;
      });
    });
    const ranked = Object.values(sold).sort((a, b) => b.revenue - a.revenue);
    const list = ranked.length >= 4
      ? ranked.slice(0, 4)
      : dishes.slice(0, 4).map((d) => ({
          name: d.name,
          category: d.category,
          qty: sold[d.name]?.qty || 0,
          revenue: sold[d.name]?.revenue || Number(d.price) || 0,
          price: Number(d.price) || 0,
          image: d.image || '/img/menu/khmer-01.jpg',
        }));
    const maxVal = Math.max(...list.map((d) => d.revenue || d.price || 1), 1);
    return list.map((d) => ({
      ...d,
      barPct: Math.max(14, Math.round(((d.revenue || d.price || 0) / maxVal) * 100)),
    }));
  }, [orders, dishes]);

  const filteredTickets = useMemo(() => {
    if (ticketFilter === 'active') {
      return orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.orderStatus)).slice(0, 6);
    }
    if (ticketFilter === 'delivered') {
      return orders.filter((o) => o.orderStatus === 'Delivered').slice(0, 6);
    }
    return orders.slice(0, 6);
  }, [orders, ticketFilter]);

  if (loading) {
    return <Loader text="Preparing YEAK dining console..." />;
  }

  // Build SVG geometry for Revenue Area Chart
  const chartW = 560;
  const chartH = 190;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxRev = Math.max(...revenueSeries.map((p) => p.total), 20);
  const niceMax = Math.ceil(maxRev / 20) * 20;

  const chartPoints = revenueSeries.map((p, i) => {
    const x = revenueSeries.length === 1
      ? padL + plotW / 2
      : padL + (i / (revenueSeries.length - 1)) * plotW;
    const y = padT + plotH - (p.total / niceMax) * plotH;
    return { ...p, x, y };
  });

  const smoothLine = chartPoints.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = arr[i - 1];
    const cx = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, '');

  const areaFillPath = chartPoints.length > 1
    ? `${smoothLine} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${chartPoints[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
    : '';

  // Donut ring geometry
  const activeDonutList = mixTab === 'payment' ? paymentMix : pipelineMix;
  const donutTotalCount = activeDonutList.reduce((s, x) => s + x.count, 0) || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = activeDonutList.reduce((acc, item) => {
    const ratio = item.count / donutTotalCount;
    const dash = ratio * circumference;
    const prevOffset = acc.length ? acc[acc.length - 1].nextOffset : 0;
    acc.push({ ...item, dash, offset: prevOffset, nextOffset: prevOffset + dash });
    return acc;
  }, []);

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* 1. Executive Service Command Banner */}
      <section className="nh-admin-banner !block !p-0 overflow-hidden">
        <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-[0.16em]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Service
              </span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">
                {todayLabel} · Phnom Penh
              </span>
            </div>
            <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1E9', fontStyle: 'normal' }}>
              Dining Room &amp; <em style={{ color: '#D4B57C' }}>Kitchen Command</em>
            </h1>
            <p className="max-w-xl">
              Real-time overview of tasting menu orders, Bakong KHQR settlement, and evening table covers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin/products"
              className="px-4 py-2.5 rounded-full bg-[#B69A70] hover:bg-[#cdb287] text-[#11100e] text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-2 shadow-sm"
            >
              <i className="fas fa-plus text-[10px]" /> Add Dish
            </Link>
            <Link
              to="/admin/reservations"
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[#F5F1E9] text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-2"
            >
              <i className="fas fa-calendar-check text-[#D4B57C] text-[11px]" /> Reservations
            </Link>
            <Link
              to="/admin/orders"
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[#F5F1E9] text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-2"
            >
              <i className="fas fa-concierge-bell text-[#D4B57C] text-[11px]" /> Kitchen Queue
            </Link>
          </div>
        </div>

        {/* Integrated Telemetry Ribbon */}
        <div className="px-6 sm:px-7 py-3 bg-black/25 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Settled Revenue</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">
              ${stats.paidRevenue.toFixed(2)} <span className="text-[11px] font-medium text-emerald-300 ml-1">{stats.paidShare}% paid</span>
            </span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Avg. Check Size</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">
              ${stats.avgTicket.toFixed(2)} <span className="text-[11px] font-normal text-stone-400 ml-1">/ ticket</span>
            </span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Bakong KHQR Share</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">
              {stats.khqrShare}% <span className="text-[11px] font-normal text-stone-400 ml-1">digital pay</span>
            </span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Dining Capacity</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">
              {stats.coversTonight}/{stats.totalCapacity} seats <span className="text-[11px] font-medium text-[#D4B57C] ml-1">{stats.occupancyPct}%</span>
            </span>
          </div>
        </div>
      </section>

      {/* 2. Standard 4-Column Executive KPI Row with Sparklines */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Gross Revenue */}
        <div className="bg-white rounded-2xl p-5 border border-[#E7E0D3] shadow-sm hover:border-[#B69A70] transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">Gross Revenue</span>
              <div className="text-[26px] font-extrabold text-[#151513] leading-tight mt-1 tabular-nums">
                ${stats.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11.5px] text-stone-500 font-medium tabular-nums">
                ៛{Math.round(stats.totalRevenue * exchangeRate).toLocaleString()} KHR
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#151513] text-[#D4B57C] flex items-center justify-center shrink-0">
              <i className="fas fa-coins text-sm" />
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#F4EFE6]">
            <Sparkline data={revenueSeries.map((r) => r.total)} color="#B69A70" id="spark-rev" />
          </div>
        </div>

        {/* KPI 2: Kitchen Orders */}
        <div className="bg-white rounded-2xl p-5 border border-[#E7E0D3] shadow-sm hover:border-[#B69A70] transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">Kitchen Orders</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-[26px] font-extrabold text-[#151513] leading-tight tabular-nums">{stats.totalOrders}</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10.5px] font-bold">
                  {stats.activeOrders} active
                </span>
              </div>
              <span className="text-[11.5px] text-stone-500 font-medium">{stats.completedOrders} delivered &amp; closed</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FAF6EE] border border-[#E7DCC7] text-[#8B6F47] flex items-center justify-center shrink-0">
              <i className="fas fa-receipt text-sm" />
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#F4EFE6]">
            <Sparkline data={[2, 4, 3, 5, 4, stats.totalOrders || 5]} color="#2D6A4F" id="spark-ord" />
          </div>
        </div>

        {/* KPI 3: Dining Covers */}
        <div className="bg-white rounded-2xl p-5 border border-[#E7E0D3] shadow-sm hover:border-[#B69A70] transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">Booked Covers</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-[26px] font-extrabold text-[#151513] leading-tight tabular-nums">{stats.coversTonight}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold">
                  {stats.bookingCount} tables
                </span>
              </div>
              <span className="text-[11.5px] text-stone-500 font-medium">{stats.occupancyPct}% of {stats.totalCapacity} seats</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FAF6EE] border border-[#E7DCC7] text-[#8B6F47] flex items-center justify-center shrink-0">
              <i className="fas fa-calendar-check text-sm" />
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-[#F4EFE6]">
            <div className="flex justify-between text-[10.5px] font-semibold text-stone-500 mb-1.5">
              <span>Dining Room Fill</span>
              <span className="tabular-nums text-[#151513]">{stats.occupancyPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#EFEAE0] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B69A70] to-[#8B6F47] transition-all duration-500"
                style={{ width: `${Math.max(8, stats.occupancyPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* KPI 4: Menu & Guests */}
        <div className="bg-white rounded-2xl p-5 border border-[#E7E0D3] shadow-sm hover:border-[#B69A70] transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">Tasting Menu</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-[26px] font-extrabold text-[#151513] leading-tight tabular-nums">{stats.totalMenuItems}</span>
                <span className="px-2 py-0.5 rounded-full bg-[#FAF6EE] border border-[#E7DCC7] text-[#7A5E35] text-[10.5px] font-bold">
                  {categories.length} courses
                </span>
              </div>
              <span className="text-[11.5px] text-stone-500 font-medium">
                Avg. ${stats.avgDishPrice.toFixed(2)} · {stats.totalCustomers} registered diners
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FAF6EE] border border-[#E7DCC7] text-[#8B6F47] flex items-center justify-center shrink-0">
              <i className="fas fa-utensils text-sm" />
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-[#F4EFE6] flex items-center justify-between text-[11px] font-semibold">
            <Link to="/admin/products" className="text-[#8B6F47] hover:text-[#151513] transition-colors">
              Edit menu &rarr;
            </Link>
            <Link to="/admin/customers" className="text-stone-500 hover:text-[#151513] transition-colors">
              Guest directory &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Interactive Analytics Row: Revenue Area Chart (8) + Payment/Pipeline Donut (4) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Revenue & Course Analytics */}
        <div className="xl:col-span-8 bg-white rounded-2xl p-6 border border-[#E7E0D3] shadow-sm flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#9A7E54] font-bold">Financial Telemetry</span>
              <h2 className="text-lg font-bold text-[#151513] m-0">
                {chartTab === 'revenue' ? 'Ticket Revenue Curve' : 'Menu Distribution by Course'}
              </h2>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-[#F5F1E9] border border-[#E7E0D3]">
              <button
                type="button"
                onClick={() => setChartTab('revenue')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border-0 cursor-pointer ${
                  chartTab === 'revenue'
                    ? 'bg-[#151513] text-[#F5F1E9] shadow-sm'
                    : 'bg-transparent text-stone-600 hover:text-[#151513]'
                }`}
              >
                Revenue Curve
              </button>
              <button
                type="button"
                onClick={() => setChartTab('courses')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border-0 cursor-pointer ${
                  chartTab === 'courses'
                    ? 'bg-[#151513] text-[#F5F1E9] shadow-sm'
                    : 'bg-transparent text-stone-600 hover:text-[#151513]'
                }`}
              >
                By Course
              </button>
            </div>
          </div>

          {chartTab === 'revenue' ? (
            <div className="relative">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto overflow-visible">
                <defs>
                  <linearGradient id="yeakAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#B69A70" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#B69A70" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines & Y Labels */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padT + plotH - t * plotH;
                  const val = Math.round(t * niceMax);
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        x2={chartW - padR}
                        y1={y}
                        y2={y}
                        stroke="#EFEAE0"
                        strokeDasharray={t === 0 ? '0' : '4 4'}
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="#8C8378"
                        fontSize="10"
                        fontWeight="600"
                      >
                        ${val}
                      </text>
                    </g>
                  );
                })}

                {/* Smooth Area & Line */}
                {areaFillPath && <path d={areaFillPath} fill="url(#yeakAreaGrad)" />}
                {smoothLine && (
                  <path
                    d={smoothLine}
                    fill="none"
                    stroke="#9A7E54"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}

                {/* Interactive Data Points */}
                {chartPoints.map((pt, i) => {
                  const active = hoveredBar === i;
                  return (
                    <g
                      key={pt.label + i}
                      onMouseEnter={() => setHoveredBar(i)}
                      onMouseLeave={() => setHoveredBar(null)}
                      className="cursor-pointer"
                    >
                      {active && (
                        <line
                          x1={pt.x}
                          x2={pt.x}
                          y1={padT}
                          y2={padT + plotH}
                          stroke="#B69A70"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={active ? 6 : 4.2}
                        fill={active ? '#151513' : '#FFFFFF'}
                        stroke="#9A7E54"
                        strokeWidth="2.4"
                      />
                      <text
                        x={pt.x}
                        y={chartH - 6}
                        textAnchor="middle"
                        fill={active ? '#151513' : '#78716C'}
                        fontSize="10"
                        fontWeight={active ? '700' : '600'}
                      >
                        #{pt.shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Dynamic Hover Footer Pill */}
              <div className="mt-3 pt-3 border-t border-[#F3EFE6] flex flex-wrap items-center justify-between gap-2 text-xs">
                {hoveredBar !== null && chartPoints[hoveredBar] ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#B69A70]" />
                      <span className="font-mono font-bold text-[#151513]">{chartPoints[hoveredBar].label}</span>
                      <span className="text-stone-500">· {chartPoints[hoveredBar].guest}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF6EE] text-[#7A5E35] font-semibold text-[11px]">
                        {chartPoints[hoveredBar].payment}
                      </span>
                      <span className="font-bold text-[#151513] tabular-nums">
                        ${chartPoints[hoveredBar].total.toFixed(2)}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="text-stone-500">Hover any ticket node to inspect guest &amp; settlement details</span>
                    <span className="font-semibold text-[#151513] tabular-nums">
                      Peak ticket: ${Math.max(...revenueSeries.map((p) => p.total), 0).toFixed(2)}
                    </span>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3.5 py-1">
              {courseStats.map((cat) => {
                const maxDishes = Math.max(...courseStats.map((c) => c.dishCount), 1);
                const pct = Math.max(12, Math.round((cat.dishCount / maxDishes) * 100));
                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={cat.image}
                          alt=""
                          className="w-7 h-7 rounded-full object-cover border border-[#E7E0D3] shrink-0"
                        />
                        <span className="font-bold text-[#151513] truncate">{cat.name}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="text-stone-500">Avg. ${cat.avgPrice.toFixed(2)}</span>
                        <span className="font-bold text-[#151513] w-16 text-right">{cat.dishCount} dishes</span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[#F3EFE6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#151513] to-[#B69A70] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Payment & Pipeline Donut Chart */}
        <div className="xl:col-span-4 bg-white rounded-2xl p-6 border border-[#E7E0D3] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#9A7E54] font-bold">Distribution</span>
              <h2 className="text-lg font-bold text-[#151513] m-0">
                {mixTab === 'payment' ? 'Payment Channels' : 'Kitchen Pipeline'}
              </h2>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-[#F5F1E9] border border-[#E7E0D3]">
              <button
                type="button"
                onClick={() => setMixTab('payment')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold border-0 cursor-pointer ${
                  mixTab === 'payment' ? 'bg-[#151513] text-[#F5F1E9]' : 'bg-transparent text-stone-600'
                }`}
              >
                Pay
              </button>
              <button
                type="button"
                onClick={() => setMixTab('pipeline')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold border-0 cursor-pointer ${
                  mixTab === 'pipeline' ? 'bg-[#151513] text-[#F5F1E9]' : 'bg-transparent text-stone-600'
                }`}
              >
                Status
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center my-2">
            <div className="relative w-36 h-36">
              <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90">
                <circle cx="66" cy="66" r={radius} fill="none" stroke="#F3EFE6" strokeWidth="14" />
                {donutSegments.map((seg, idx) => (
                  <circle
                    key={seg.label}
                    cx="66"
                    cy="66"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={hoveredSlice === idx ? 17 : 14}
                    strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                    strokeDashoffset={-seg.offset}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredSlice(idx)}
                    onMouseLeave={() => setHoveredSlice(null)}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-[10px] uppercase tracking-[0.16em] text-stone-500 font-bold">
                  {hoveredSlice !== null && donutSegments[hoveredSlice]
                    ? `${donutSegments[hoveredSlice].pct}%`
                    : 'Total'}
                </span>
                <span className="text-xl font-extrabold text-[#151513] tabular-nums leading-tight">
                  {hoveredSlice !== null && donutSegments[hoveredSlice]
                    ? donutSegments[hoveredSlice].count
                    : stats.totalOrders}
                </span>
                <span className="text-[10px] text-stone-500 font-medium">
                  {hoveredSlice !== null && donutSegments[hoveredSlice]
                    ? donutSegments[hoveredSlice].label.split(' ')[0]
                    : 'Orders'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 mt-3 pt-3 border-t border-[#F3EFE6]">
            {donutSegments.map((seg, idx) => (
              <div
                key={seg.label}
                onMouseEnter={() => setHoveredSlice(idx)}
                onMouseLeave={() => setHoveredSlice(null)}
                className={`flex items-center justify-between text-xs px-2 py-1.5 rounded-lg transition-colors cursor-default ${
                  hoveredSlice === idx ? 'bg-[#FAF6EE]' : ''
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                  <span className="font-semibold text-[#151513] truncate">{seg.label}</span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  {seg.amount !== undefined && (
                    <span className="text-stone-500">${seg.amount.toFixed(0)}</span>
                  )}
                  <span className="font-bold text-[#151513] w-9 text-right">{seg.pct}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Live Operations Row: Kitchen Ticket Board (7) + Dining Room Zones & Host Desk (5) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Live Kitchen Ticket Board */}
        <div className="xl:col-span-7 bg-white rounded-2xl p-6 border border-[#E7E0D3] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#9A7E54] font-bold">Live Tickets</span>
              <h2 className="text-lg font-bold text-[#151513] m-0">Kitchen Dispatch Board</h2>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex p-0.5 rounded-lg bg-[#F5F1E9] border border-[#E7E0D3]">
                {[
                  { id: 'all', label: `All (${orders.length})` },
                  { id: 'active', label: `Active (${stats.activeOrders})` },
                  { id: 'delivered', label: `Done (${stats.completedOrders})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTicketFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border-0 cursor-pointer transition-all ${
                      ticketFilter === f.id
                        ? 'bg-[#151513] text-[#F5F1E9]'
                        : 'bg-transparent text-stone-600 hover:text-[#151513]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <Link to="/admin/orders" className="text-xs font-bold text-[#8B6F47] hover:text-[#151513] ml-1 whitespace-nowrap">
                All &rarr;
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Guest</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-stone-500 text-sm">
                      No tickets match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((o) => (
                    <tr key={o.id}>
                      <td className="font-mono font-bold text-xs text-[#151513] whitespace-nowrap">{o.id}</td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-[#151513] text-[#D4B57C] text-[11px] font-serif italic font-semibold flex items-center justify-center shrink-0">
                            {(o.customerName || 'G').charAt(0)}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[#151513] leading-tight truncate">{o.customerName}</div>
                            <div className="text-[11px] text-stone-500">{o.date}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-xs text-stone-600 whitespace-nowrap">
                        {o.paymentMethod || 'Order'}
                      </td>
                      <td className="font-bold text-sm text-[#151513] tabular-nums whitespace-nowrap">
                        ${Number(o.total || 0).toFixed(2)}
                      </td>
                      <td className="whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${STATUS_BADGE[o.orderStatus] || 'bg-stone-100 text-stone-700'}`}>
                          {o.orderStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Dining Room Zones & Upcoming Reservations */}
        <div className="xl:col-span-5 space-y-6">
          {/* Dining Room Floor Plan Telemetry */}
          <div className="bg-white rounded-2xl p-6 border border-[#E7E0D3] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#9A7E54] font-bold">Floor Telemetry</span>
                <h2 className="text-base font-bold text-[#151513] m-0">Dining Room Zones</h2>
              </div>
              <Link to="/admin/reservations" className="text-xs font-bold text-[#8B6F47] hover:text-[#151513]">
                Host Desk &rarr;
              </Link>
            </div>
            <div className="space-y-3.5">
              {zoneOccupancy.map((z) => (
                <div key={z.id}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#151513]">{z.label}</span>
                    <span className="tabular-nums text-stone-600 font-medium">
                      <strong className="text-[#151513]">{z.booked}</strong> / {z.capacity} seats ({z.pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F3EFE6] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(z.booked > 0 ? 10 : 0, z.pct)}%`, backgroundColor: z.accent }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Upcoming Seating Cards */}
            <div className="mt-5 pt-4 border-t border-[#F3EFE6] space-y-2.5">
              <span className="block text-[10px] uppercase tracking-[0.2em] text-stone-500 font-bold">Next Arrivals</span>
              {reservations.slice(0, 3).map((r) => (
                <div key={r.id} className="p-3 rounded-xl bg-[#FAF8F4] border border-[#EFEAE0] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="px-2.5 py-1.5 rounded-lg bg-[#151513] text-[#D4B57C] text-[11px] font-bold tabular-nums shrink-0">
                      {r.time || '19:00'}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#151513] truncate">{r.name}</div>
                      <div className="text-[11.5px] text-stone-500">{r.date} · {r.guests} guests</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E2D8C7] text-[#7A5E35] text-[10px] font-bold uppercase shrink-0">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Signature Culinary Showcase Row */}
      <section className="bg-white rounded-2xl p-6 border border-[#E7E0D3] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#9A7E54] font-bold">Culinary Highlights</span>
            <h2 className="text-lg font-bold text-[#151513] m-0">Signature Dishes Performance</h2>
          </div>
          <Link to="/admin/products" className="text-xs font-bold text-[#8B6F47] hover:text-[#151513]">
            Manage full menu ({dishes.length} dishes) &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {bestSellers.map((dish, idx) => (
            <div
              key={dish.name + idx}
              className="p-4 rounded-xl bg-[#FAF8F4] border border-[#EFEAE0] hover:border-[#B69A70] transition-all flex flex-col justify-between"
            >
              <div className="flex items-center gap-3">
                <img
                  src={dish.image}
                  alt={dish.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                />
                <div className="min-w-0">
                  <span className="block text-[10px] uppercase tracking-[0.14em] text-[#9A7E54] font-bold truncate">
                    {dish.category || 'Signature'}
                  </span>
                  <div className="font-bold text-sm text-[#151513] truncate">{dish.name}</div>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="text-stone-500 font-medium">
                    {dish.qty > 0 ? `${dish.qty} ordered` : 'Featured course'}
                  </span>
                  <span className="font-mono font-bold text-sm text-[#151513] tabular-nums">
                    ${Number(dish.revenue || dish.price || 0).toFixed(2)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#EAE2D3] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#B69A70]"
                    style={{ width: `${dish.barPct}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
