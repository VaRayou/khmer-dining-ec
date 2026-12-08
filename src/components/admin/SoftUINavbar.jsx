import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import notificationService from '../../services/notificationService';
import { orderService } from '../../services/orderService';
import { reservationService } from '../../services/reservationService';
import { settingsService } from '../../services/settingsService';

function formatTimeAgo(isoString) {
  if (!isoString) return 'Just now';
  try {
    const diff = (Date.now() - new Date(isoString).getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return new Date(isoString).toLocaleDateString();
  } catch {
    return 'Recently';
  }
}

function getNotificationIcon(type, category) {
  const t = (type || category || '').toLowerCase();
  if (t === 'inventory' || t.includes('stock')) {
    return {
      icon: 'fa-boxes-stacked',
      bg: 'bg-amber-100 text-amber-700 border-amber-200',
      label: 'Inventory',
    };
  }
  if (t === 'payment' || t.includes('khqr')) {
    return {
      icon: 'fa-qrcode',
      bg: 'bg-blue-100 text-blue-700 border-blue-200',
      label: 'Payment',
    };
  }
  if (t === 'order' || t.includes('checkout')) {
    return {
      icon: 'fa-bag-shopping',
      bg: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      label: 'Order',
    };
  }
  if (t === 'customer' || t.includes('support')) {
    return {
      icon: 'fa-headset',
      bg: 'bg-purple-100 text-purple-700 border-purple-200',
      label: 'Support',
    };
  }
  return {
    icon: 'fa-bell',
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    label: 'System',
  };
}

function SoftUINavbar({ onToggleSidebar }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Notification state
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filterMode, setFilterMode] = useState('all'); // 'all' or 'unread'
  const notifDropdownRef = useRef(null);
  const profileDropdownRef = useRef(null);
  const readLiveIdsRef = useRef(new Set());
  const deletedLiveIdsRef = useRef(new Set());

  // Load notifications
  const loadNotifications = async () => {
    try {
      const [list, orders, reservations, cfg] = await Promise.all([
        notificationService.getNotifications({ limit: 20 }).catch(() => []),
        orderService.getOrders().catch(() => []),
        reservationService.getReservations().catch(() => []),
        settingsService.getSettings().catch(() => null),
      ]);
      const showOrderAlerts = cfg?.notifications?.emailNewOrder !== false;
      const showResAlerts = cfg?.notifications?.reservationAlerts !== false;

      const pendingOrderAlerts = showOrderAlerts
        ? (Array.isArray(orders) ? orders : [])
            .filter((o) => String(o.orderStatus || o.status || '').toLowerCase() === 'pending')
            .slice(0, 5)
            .map((o) => ({
              id: `live-order-${o.id}`,
              title: `New Kitchen Order · ${o.id}`,
              message: `${o.customerName || 'Guest'} · $${Number(o.total || 0).toFixed(2)} (${o.paymentMethod || 'Order'})`,
              type: 'order',
              category: 'order',
              is_read: false,
              created_at: o.date || new Date().toISOString(),
              link: '/admin/orders',
            }))
        : [];

      const requestedBookingAlerts = showResAlerts
        ? (Array.isArray(reservations) ? reservations : [])
            .filter((r) => String(r.status || '').toLowerCase() === 'requested')
            .slice(0, 5)
            .map((r) => ({
              id: `live-res-${r.id}`,
              title: `New Table Request · ${r.guests} Guests`,
              message: `${r.name} · ${r.date} at ${r.time}`,
              type: 'reservation',
              category: 'reservation',
              is_read: false,
              created_at: r.createdAt || r.created_at || new Date().toISOString(),
              link: '/admin/reservations',
            }))
        : [];

      const combined = [...pendingOrderAlerts, ...requestedBookingAlerts, ...(Array.isArray(list) ? list : [])]
        .filter((n) => !deletedLiveIdsRef.current.has(String(n.id || n._id)))
        .map((n) => (readLiveIdsRef.current.has(String(n.id || n._id)) ? { ...n, is_read: true } : n));
      setNotifications(combined);
      const count = combined.filter((n) => !n.is_read).length;
      setUnreadCount(count);
    } catch (err) {
      console.warn('Error loading notifications:', err);
    }
  };

  useEffect(() => {
    loadNotifications();
    const poll = setInterval(loadNotifications, 15000);

    // Subscribe to notification and settings events
    const unsubscribe = notificationService.subscribe(() => {
      loadNotifications();
    });
    const unsubSettings = settingsService.subscribe(() => {
      loadNotifications();
    });

    return () => {
      clearInterval(poll);
      if (typeof unsubscribe === 'function') unsubscribe();
      if (typeof unsubSettings === 'function') unsubSettings();
    };
  }, []);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isSyntheticLive = (id) => String(id || '').startsWith('live-');

  const handleMarkAsRead = async (e, id) => {
    e.stopPropagation();
    if (isSyntheticLive(id)) {
      readLiveIdsRef.current.add(String(id));
      await loadNotifications();
      return;
    }
    await notificationService.markAsRead(id);
    await loadNotifications();
  };

  const handleMarkAllRead = async () => {
    notifications.forEach((n) => {
      const nid = String(n.id || n._id || '');
      if (isSyntheticLive(nid)) readLiveIdsRef.current.add(nid);
    });
    await notificationService.markAllAsRead();
    await loadNotifications();
  };

  const handleClearAll = async () => {
    notifications.forEach((n) => {
      const nid = String(n.id || n._id || '');
      if (isSyntheticLive(nid)) deletedLiveIdsRef.current.add(nid);
    });
    await notificationService.clearAll(false);
    await loadNotifications();
  };

  const handleItemClick = async (notif) => {
    const nid = notif.id || notif._id;
    if (!notif.is_read) {
      if (isSyntheticLive(nid)) {
        readLiveIdsRef.current.add(String(nid));
      } else {
        await notificationService.markAsRead(nid);
      }
    }
    setShowNotifMenu(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleDeleteItem = async (e, id) => {
    e.stopPropagation();
    if (isSyntheticLive(id)) {
      deletedLiveIdsRef.current.add(String(id));
      await loadNotifications();
      return;
    }
    await notificationService.deleteNotification(id);
    await loadNotifications();
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('products') || path.includes('menu')) return 'Menu Items';
    if (path.includes('categories')) return 'Food Categories';
    if (path.includes('reservations')) return 'Table Reservations';
    if (path.includes('orders')) return 'Kitchen Orders';
    if (path.includes('users')) return 'Team & Users';
    if (path.includes('settings')) return 'Restaurant Settings';
    if (path.includes('payments')) return 'KHQR Payments';
    if (path.includes('inventory')) return 'Kitchen Inventory';
    if (path.includes('customers')) return 'Guest Directory';
    if (path.includes('reports')) return 'Dining Reports';
    return 'Dining Overview';
  };

  const pageTitle = getPageTitle();

  const displayedNotifications = filterMode === 'unread'
    ? notifications.filter((n) => !n.is_read)
    : notifications;

  return (
    <nav
      className="sticky top-0 z-20 flex items-center justify-between px-5 sm:px-7 py-3 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#E7E0D3] transition-all"
      navbar-main="true"
    >
      <div className="flex items-center justify-between w-full max-w-[1380px] mx-auto gap-4">
        {/* Left: Mobile Menu Trigger + Clean Page Heading */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="xl:hidden w-9 h-9 rounded-lg border border-[#DFD7C8] bg-white text-[#151513] flex items-center justify-center cursor-pointer"
            aria-label="Toggle sidebar"
          >
            <i className="fas fa-bars text-sm" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#8B7352] font-bold">
              <span>YEAK</span>
              <span className="text-stone-400">/</span>
              <span className="text-stone-500">{pageTitle}</span>
            </div>
            <div className="flex items-center gap-2.5 mt-0.5">
              <h6 className="mb-0 font-bold text-[#151513] text-lg sm:text-xl tracking-tight truncate">{pageTitle}</h6>
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10.5px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Evening Service
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center justify-end gap-3">
          {/* Clean Flex Search Box (icon never overlaps placeholder) */}
          <div className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg border border-[#DFD7C8] bg-white focus-within:border-[#B69A70] transition w-52 lg:w-64">
            <i className="fas fa-search text-xs text-stone-400 flex-shrink-0" />
            <input
              type="text"
              className="w-full h-full bg-transparent border-0 outline-none text-xs text-[#151513] placeholder:text-stone-400 p-0 m-0"
              placeholder="Search orders, dishes..."
            />
          </div>

          <ul className="flex flex-row justify-end pl-0 mb-0 list-none items-center gap-2.5">
            {/* Live Currency Exchange Rate Pill ($ & ៛) */}
            <li className="flex items-center">
              <div
                className="px-3.5 py-1.5 text-xs font-bold rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 shadow-soft-xs"
                title="Default Exchange Rate: 1 USD = 4,080 KHR"
              >
                <span className="text-sm">🇰🇭</span>
                <span className="font-mono">1$ = 4,080 ៛</span>
              </div>
            </li>

            {/* User / Sign In */}
            <li className="relative flex items-center" ref={profileDropdownRef}>
              {user ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="flex items-center gap-2 px-2.5 py-2 font-bold text-sm text-slate-700 hover:text-slate-900 rounded-lg hover:bg-gray-100 transition-all"
                  >
                    <i className="fas fa-user-circle text-base text-slate-600" />
                    <span className="hidden sm:inline font-bold text-xs">{user.name || 'Admin'}</span>
                    <i className="fas fa-angle-down text-3xs text-slate-400" />
                  </button>

                  {showProfileMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-soft-xl border border-gray-100 py-2 z-50 text-sm">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="font-bold text-slate-800 text-xs mb-0">{user.name}</p>
                        <p className="text-3xs text-slate-400 mb-0 truncate">{user.email}</p>
                      </div>
                      <Link
                        to="/account"
                        className="block px-4 py-2 text-slate-600 hover:bg-gray-50 text-xs font-semibold"
                        onClick={() => setShowProfileMenu(false)}
                      >
                        <i className="fas fa-user mr-2 text-slate-400" /> Profile
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center"
                      >
                        <i className="fas fa-sign-out-alt mr-2 text-red-400" /> Logout
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="block px-2.5 py-1.5 font-bold transition-all text-sm text-slate-600 hover:text-slate-900"
                >
                  <i className="fas fa-user sm:mr-1.5" />
                  <span className="hidden sm:inline text-xs font-bold">Sign In</span>
                </Link>
              )}
            </li>

            {/* Settings Link */}
            <li className="flex items-center px-1">
              <Link
                to="/admin/settings"
                className="w-9 h-9 flex items-center justify-center transition-all text-sm text-stone-600 hover:text-[#151513] rounded-xl hover:bg-stone-100"
                title="Admin Settings"
              >
                <i className="fas fa-cog text-base" />
              </Link>
            </li>

            {/* Notifications Bell with Live Badge and Interactive Dropdown */}
            <li className="relative flex items-center px-1" ref={notifDropdownRef}>
              <button
                type="button"
                className={`w-9 h-9 flex items-center justify-center transition-all text-sm rounded-xl relative ${
                  showNotifMenu
                    ? 'bg-purple-100 text-purple-700 shadow-soft-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-gray-100'
                }`}
                title="Notification Center"
                onClick={() => setShowNotifMenu(!showNotifMenu)}
              >
                <i className="fas fa-bell text-base" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-sm animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Center Dropdown */}
              {showNotifMenu && (
                <div className="absolute right-0 top-full mt-2 w-[340px] sm:w-[400px] bg-white rounded-2xl shadow-soft-2xl border border-gray-100 py-3 z-50 overflow-hidden text-slate-700 animate-fadeIn">
                  {/* Dropdown Header */}
                  <div className="px-4 pb-3 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-slate-900 text-sm tracking-tight">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[11px] font-bold text-purple-600 hover:text-purple-800 transition-colors"
                          title="Mark all notifications as read"
                        >
                          Mark all read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleClearAll}
                        className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 transition-colors"
                        title="Clear all alerts"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {/* Filter Pills */}
                  <div className="px-4 py-2 bg-slate-50 border-b border-gray-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFilterMode('all')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                        filterMode === 'all'
                          ? 'bg-white text-slate-900 shadow-soft-xs border border-gray-200'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      All ({notifications.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterMode('unread')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                        filterMode === 'unread'
                          ? 'bg-white text-slate-900 shadow-soft-xs border border-gray-200'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Unread ({unreadCount})
                    </button>
                  </div>

                  {/* Notification Items List */}
                  <div className="max-h-[360px] overflow-y-auto divide-y divide-gray-50">
                    {displayedNotifications.length === 0 ? (
                      <div className="py-8 text-center px-4">
                        <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl mb-2">
                          <i className="fas fa-check" />
                        </div>
                        <p className="text-xs font-bold text-slate-700 mb-0.5">All Caught Up!</p>
                        <p className="text-[11px] text-slate-400 mb-0">No unread notifications at this time.</p>
                      </div>
                    ) : (
                      displayedNotifications.map((item) => {
                        const id = item.id || item._id;
                        const iconData = getNotificationIcon(item.type, item.category);
                        const isUnread = !item.is_read;

                        return (
                          <div
                            key={id}
                            onClick={() => handleItemClick(item)}
                            className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer relative group ${
                              isUnread ? 'bg-purple-50/40 hover:bg-purple-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            {/* Type Icon Badge */}
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 border ${iconData.bg}`}
                            >
                              <i className={`fas ${iconData.icon}`} />
                            </div>

                            {/* Details */}
                            <div className="flex-1 min-w-0 pr-4">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="font-bold text-xs text-slate-900 truncate">
                                  {item.title}
                                </span>
                                {item.priority === 'urgent' && (
                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-rose-100 text-rose-700">
                                    Urgent
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed mb-1">
                                {item.message}
                              </p>
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span className="font-medium">{formatTimeAgo(item.created_at)}</span>
                                {item.link && (
                                  <span className="text-purple-600 font-bold group-hover:underline flex items-center gap-1">
                                    View <i className="fas fa-chevron-right text-[8px]" />
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Unread indicator dot & quick actions */}
                            <div className="shrink-0 flex flex-col items-center gap-1.5 pt-1">
                              {isUnread && (
                                <button
                                  type="button"
                                  onClick={(e) => handleMarkAsRead(e, id)}
                                  className="w-2.5 h-2.5 rounded-full bg-purple-600 hover:scale-125 transition-transform"
                                  title="Mark as read"
                                />
                              )}
                              <button
                                type="button"
                                onClick={(e) => handleDeleteItem(e, id)}
                                className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity text-xs p-1"
                                title="Dismiss notification"
                              >
                                <i className="fas fa-times" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Dropdown Footer */}
                  <div className="px-4 pt-2.5 pb-1 border-t border-gray-100 bg-slate-50/50 flex items-center justify-between text-[11px]">
                    <Link
                      to="/admin/inventory"
                      onClick={() => setShowNotifMenu(false)}
                      className="font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                    >
                      <i className="fas fa-warehouse text-slate-400" /> Low Stock
                    </Link>
                    <Link
                      to="/admin/orders"
                      onClick={() => setShowNotifMenu(false)}
                      className="font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                    >
                      <i className="fas fa-receipt text-slate-400" /> Recent Orders
                    </Link>
                  </div>
                </div>
              )}
            </li>

            {/* Mobile Sidenav Toggle */}
            <li className="flex items-center pl-2 xl:hidden">
              <button
                type="button"
                className="p-2 transition-all text-sm text-slate-600"
                onClick={onToggleSidebar}
              >
                <i className="fas fa-bars text-base" />
              </button>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default SoftUINavbar;
