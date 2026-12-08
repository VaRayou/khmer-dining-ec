import React, { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Loader from '../components/common/Loader';

// Layouts
import ShopLayout from '../layouts/ShopLayout';
import AuthLayout from '../layouts/AuthLayout';
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));

// Common Components
import ProtectedRoute from '../components/common/ProtectedRoute';

// Auth Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';

// Customer / Shop Pages
import Home from '../pages/shop/Home';
import Shop from '../pages/shop/Shop';
import ProductDetails from '../pages/shop/ProductDetails';
import Cart from '../pages/shop/Cart';
import Checkout from '../pages/shop/Checkout';
import OrderSuccess from '../pages/shop/OrderSuccess';
import Profile from '../pages/shop/Profile';
import Contact from '../pages/shop/Contact';
import Location from '../pages/shop/Location';
import About from '../pages/shop/About';
import Wishlist from '../pages/shop/Wishlist';
import Reservation from '../pages/shop/Reservation';

// Admin Pages (lazy-loaded so the customer storefront loads fast)
const Dashboard = lazy(() => import('../pages/admin/Dashboard'));
const ManageProducts = lazy(() => import('../pages/admin/ManageProducts'));
const ManageCategories = lazy(() => import('../pages/admin/ManageCategories'));
const ManageInventory = lazy(() => import('../pages/admin/ManageInventory'));
const ManageCustomers = lazy(() => import('../pages/admin/ManageCustomers'));
const ManageFulfillment = lazy(() => import('../pages/admin/ManageFulfillment'));
const Reports = lazy(() => import('../pages/admin/Reports'));
const ManageUsers = lazy(() => import('../pages/admin/ManageUsers'));
const ManageOrders = lazy(() => import('../pages/admin/ManageOrders'));
const ManageReservations = lazy(() => import('../pages/admin/ManageReservations'));
const Settings = lazy(() => import('../pages/admin/Settings'));

// 404 Page
import NotFound from '../pages/NotFound';

function AppRoutes() {
  return (
    <Routes>
      {/* 1. Customer Storefront Routes */}
      <Route path="/" element={<ShopLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="shop/:id" element={<ProductDetails />} />
        {/* Restaurant & legacy aliases */}
        <Route path="menu" element={<Shop />} />
        <Route path="menu/:id" element={<ProductDetails />} />
        <Route path="products" element={<Shop />} />
        <Route path="product-details" element={<ProductDetails />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="reservation" element={<Reservation />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order-success" element={<OrderSuccess />} />
        <Route path="account" element={<Profile />} />
        <Route path="profile" element={<Profile />} />
        <Route path="contact" element={<Contact />} />
        <Route path="location" element={<Location />} />
        <Route path="about" element={<About />} />
      </Route>

      {/* 2. Authentication Routes */}
      <Route element={<AuthLayout />}>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* 3. Protected Admin Routes (Role-Based Access Control) */}
      <Route
        path="admin"
        element={
          <ProtectedRoute allowedRoles={['admin', 'staff', 'driver']}>
            <Suspense fallback={<Loader text="Loading restaurant console..." />}>
              <AdminLayout />
            </Suspense>
          </ProtectedRoute>
        }
      >
        {/* Dashboard: Admin & Staff */}
        <Route
          index
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Menu Management (Products): Admin & Staff */}
        <Route
          path="products"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <ManageProducts />
            </ProtectedRoute>
          }
        />
        <Route
          path="menu"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <ManageProducts />
            </ProtectedRoute>
          }
        />

        {/* Categories: Admin & Staff */}
        <Route
          path="categories"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <ManageCategories />
            </ProtectedRoute>
          }
        />

        {/* Inventory & Suppliers Management: Admin & Staff */}
        <Route
          path="inventory"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <ManageInventory />
            </ProtectedRoute>
          }
        />

        {/* Orders & Deliveries: Admin, Staff, and Driver */}
        <Route
          path="orders"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff', 'driver']}>
              <ManageOrders />
            </ProtectedRoute>
          }
        />

        {/* Table Reservations: Admin & Staff */}
        <Route
          path="reservations"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <ManageReservations />
            </ProtectedRoute>
          }
        />

        {/* Fulfillment, Shipments & Reverse Logistics: Admin, Staff, and Driver */}
        <Route
          path="fulfillment"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff', 'driver']}>
              <ManageFulfillment />
            </ProtectedRoute>
          }
        />

        {/* Customers 360 & Support Desk: Admin & Staff */}
        <Route
          path="customers"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <ManageCustomers />
            </ProtectedRoute>
          }
        />

        {/* Reports & Analytics Center: Admin & Staff */}
        <Route
          path="reports"
          element={
            <ProtectedRoute allowedRoles={['admin', 'staff']}>
              <Reports />
            </ProtectedRoute>
          }
        />

        {/* User Management & Accounts: Admin ONLY */}
        <Route
          path="users"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageUsers />
            </ProtectedRoute>
          }
        />

        {/* System Settings & API Reference: Admin ONLY */}
        <Route
          path="settings"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Settings />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* 4. Fallback 404 Route */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;

