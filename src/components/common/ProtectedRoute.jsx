import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Loader from './Loader';

function ProtectedRoute({ children, allowedRoles = null, requiredRole = null }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader fullPage text="Checking authorization..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Determine authorized roles
  let roles = null;
  if (allowedRoles) {
    roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  } else if (requiredRole) {
    roles = [requiredRole];
  }

  const userRole = (user?.role || 'customer').toLowerCase();

  if (roles && !roles.includes(userRole)) {
    // If a driver attempts to open a page they are not permitted, redirect them to orders
    if (userRole === 'driver' && location.pathname !== '/admin/orders') {
      return <Navigate to="/admin/orders" replace />;
    }

    // Role-specific messaging
    const roleTitles = {
      admin: 'Administrator',
      staff: 'Staff Member',
      driver: 'Delivery Driver',
      customer: 'Customer',
    };

    const isCustomer = userRole === 'customer';

    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-100 shadow-soft-2xl text-center">
          <div className="w-20 h-20 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center text-3xl mx-auto mb-5 shadow-soft-xs">
            <i className="fas fa-shield-alt"></i>
          </div>
          <h3 className="text-2xl font-black text-slate-800 tracking-tight mb-2">
            Access Restricted
          </h3>
          <p className="text-sm font-medium text-slate-500 leading-relaxed mb-6">
            Signed in as <strong className="text-slate-800">{user?.name || user?.email}</strong> with role{' '}
            <span className="font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
              {roleTitles[userRole] || userRole}
            </span>
            .<br />
            {isCustomer
              ? 'Customer accounts only have access to the storefront catalog, cart, checkout, and order history.'
              : 'Your assigned role does not possess permissions to view or edit this section.'}
          </p>

          <div className="flex flex-col gap-2.5">
            <Link
              to="/"
              style={{ background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)' }}
              className="w-full py-3 px-5 rounded-xl text-sm font-extrabold text-white shadow-soft-md hover:scale-102 transition-all block text-center uppercase tracking-wide"
            >
              <i className="fas fa-shopping-bag mr-2"></i> Return to Store
            </Link>
            {userRole === 'staff' && (
              <Link
                to="/admin/dashboard"
                className="w-full py-2.5 px-5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all block text-center"
              >
                Go to Staff Dashboard
              </Link>
            )}
            {userRole === 'driver' && (
              <Link
                to="/admin/orders"
                className="w-full py-2.5 px-5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all block text-center"
              >
                Go to Deliveries Dispatch
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
