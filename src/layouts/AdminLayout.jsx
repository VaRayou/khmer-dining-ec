import React, { useState, useEffect } from 'react';
import { Outlet, Link } from 'react-router-dom';
import SoftUISidebar from '../components/admin/SoftUISidebar';
import SoftUINavbar from '../components/admin/SoftUINavbar';

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (typeof window.__loadYeakAdminAssets === 'function') {
      window.__loadYeakAdminAssets();
    }
    document.documentElement.style.fontSize = '16px';
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, []);

  return (
    <div className="soft-ui-admin-root nh-admin min-h-screen bg-[#F7F4EE] font-sans text-[#1c1a17] antialiased print:bg-white print:min-h-0 print:p-0">
      <div className="no-print print:hidden">
        <SoftUISidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>

      <main
        id="main-content"
        className="nh-admin-main relative h-full min-h-screen transition-all duration-200 flex flex-col justify-between print:m-0 print:p-0 print:w-full print:static print:min-h-0 print:border-none print:shadow-none"
      >
        <div>
          <div className="no-print print:hidden">
            <SoftUINavbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
          </div>

          <div className="w-full max-w-[1380px] px-4 sm:px-7 py-6 mx-auto print:p-0 print:m-0 print:w-full">
            <Outlet />
          </div>
        </div>

        <footer className="no-print pt-4 px-8 pb-6 print:hidden border-t border-[#E7E0D3]/70 mt-8">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
            <span>&copy; {new Date().getFullYear()} YEAK · Modern Khmer Fine Dining Console</span>
            <div className="flex items-center gap-5 font-medium">
              <Link to="/" className="hover:text-[#151513] transition-colors">Storefront</Link>
              <Link to="/admin/products" className="hover:text-[#151513] transition-colors">Menu</Link>
              <Link to="/admin/orders" className="hover:text-[#151513] transition-colors">Orders</Link>
              <Link to="/admin/reservations" className="hover:text-[#151513] transition-colors">Reservations</Link>
              <Link to="/admin/settings" className="hover:text-[#151513] transition-colors">Settings</Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default AdminLayout;
