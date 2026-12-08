import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { settingsService, DEFAULT_SETTINGS } from '../../services/settingsService';

function SoftUISidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const role = (user?.role || 'customer').toLowerCase();
  const [brandName, setBrandName] = useState(() => settingsService.getCachedSync()?.restaurantName || DEFAULT_SETTINGS.restaurantName);

  useEffect(() => {
    let alive = true;
    settingsService.getSettings().then((s) => { if (alive && s?.restaurantName) setBrandName(s.restaurantName); });
    const unsub = settingsService.subscribe((s) => { if (alive && s?.restaurantName) setBrandName(s.restaurantName); });
    return () => { alive = false; unsub(); };
  }, []);

  const primaryNav = [
    { to: '/admin/dashboard', label: 'Overview', icon: 'fas fa-chart-line', roles: ['admin', 'staff'] },
    { to: '/admin/products', label: 'Menu Items', icon: 'fas fa-utensils', roles: ['admin', 'staff'] },
    { to: '/admin/categories', label: 'Food Categories', icon: 'fas fa-layer-group', roles: ['admin', 'staff'] },
    { to: '/admin/orders', label: role === 'driver' ? 'Deliveries' : 'Kitchen Orders', icon: 'fas fa-concierge-bell', roles: ['admin', 'staff', 'driver'] },
    { to: '/admin/reservations', label: 'Reservations', icon: 'fas fa-calendar-check', roles: ['admin', 'staff'] },
  ].filter((item) => item.roles.includes(role));

  const secondaryNav = [
    { to: '/admin/customers', label: 'Guests', icon: 'fas fa-user-friends', roles: ['admin', 'staff'] },
    { to: '/admin/reports', label: 'Reports', icon: 'fas fa-file-invoice-dollar', roles: ['admin', 'staff'] },
    { to: '/admin/users', label: 'Team & Users', icon: 'fas fa-shield-alt', roles: ['admin'] },
    { to: '/admin/settings', label: 'Settings', icon: 'fas fa-sliders-h', roles: ['admin'] },
  ].filter((item) => item.roles.includes(role));

  const renderItem = (item) => (
    <li key={item.to} className="w-full">
      <NavLink
        to={item.to}
        onClick={onClose}
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-1.5 mx-3 rounded-lg text-[13px] font-medium transition-all ${
            isActive
              ? 'bg-[#B69A70]/15 text-[#F5F1E9] border border-[#B69A70]/35'
              : 'text-stone-400 hover:text-[#F5F1E9] hover:bg-white/5 border border-transparent'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-colors ${
                isActive ? 'bg-[#B69A70] text-[#141312]' : 'bg-white/5 text-[#B69A70]'
              }`}
            >
              <i className={item.icon} />
            </span>
            <span className="truncate">{item.label}</span>
          </>
        )}
      </NavLink>
    </li>
  );

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm xl:hidden"
          onClick={onClose}
        />
      )}

      <aside
        id="sidenav-main"
        style={{ scrollbarWidth: 'none' }}
        className={`w-64 max-w-64 z-40 xl:z-20 fixed inset-y-0 left-0 m-0 flex flex-col justify-between overflow-y-auto rounded-none border-r border-[#2a2722] bg-[#141312] text-[#F5F1E9] antialiased shadow-xl transition-transform duration-200 xl:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-expanded={isOpen}
      >
        <div>
          {/* Minimalist Fine-Dining Brand Header */}
          <div className="px-5 pt-4 pb-3.5 border-b border-white/10">
            <div className="flex items-center justify-between">
              <Link
                className="flex items-center gap-3 whitespace-nowrap"
                to={role === 'driver' ? '/admin/orders' : '/admin/dashboard'}
              >
                <img
                  src="/img/yeak-logo.png"
                  alt={brandName}
                  className="w-10 h-10 object-contain flex-shrink-0"
                />
                <div className="leading-none">
                  <span className="block font-serif italic text-2xl text-[#F5F1E9]">{brandName}</span>
                  <span className="block text-[9px] uppercase tracking-[0.26em] text-[#B69A70] mt-1 font-semibold">
                    Restaurant Console
                  </span>
                </div>
              </Link>
              <button
                type="button"
                className="p-1.5 text-stone-400 hover:text-white xl:hidden bg-transparent border-0"
                onClick={onClose}
                aria-label="Close navigation"
              >
                <i className="fas fa-times" />
              </button>
            </div>
          </div>

          {/* Primary Restaurant Operations */}
          <div className="py-3 space-y-3">
            <div>
              <p className="px-5 mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.22em] text-stone-500">
                Dining &amp; Kitchen
              </p>
              <ul className="flex flex-col gap-0.5 pl-0 mb-0 list-none">
                {primaryNav.map(renderItem)}
              </ul>
            </div>

            {secondaryNav.length > 0 && (
              <div>
                <p className="px-5 mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.22em] text-stone-500">
                  Management
                </p>
                <ul className="flex flex-col gap-0.5 pl-0 mb-0 list-none">
                  {secondaryNav.map(renderItem)}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Clean Sidebar Footer */}
        <div className="p-3.5 border-t border-white/10 space-y-2.5">
          <div className="flex items-center gap-2.5 px-1.5">
            <span className="w-7 h-7 rounded-full bg-[#24211d] border border-[#B69A70]/40 text-[#B69A70] flex items-center justify-center font-serif italic text-xs shrink-0">
              {(user?.name || 'A').charAt(0)}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#F5F1E9] truncate">{user?.name || 'Administrator'}</div>
              <div className="text-[9.5px] uppercase tracking-wider text-stone-400">{role}</div>
            </div>
          </div>
          <Link
            to="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-white/5 hover:bg-[#B69A70] text-[#F5F1E9] hover:text-[#141312] border border-white/10 hover:border-[#B69A70] text-[11.5px] font-semibold transition-all"
          >
            <i className="fas fa-external-link-alt text-[10px]" /> Open Dining Storefront
          </Link>
        </div>
      </aside>
    </>
  );
}

export default SoftUISidebar;
