import React, { useEffect } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ShoppingBag, ArrowRight } from 'lucide-react';
import ShopNavbar from '../components/shop/ShopNavbar';
import Footer from '../components/user/Footer';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { WishlistProvider } from '../context/WishlistContext';
import '../styles/restaurant.css';

function ShopLayout() {
  const { notification, cartCount, cartTotal } = useCart();
  const { isKhmer } = useLanguage();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isDishDetail = /^\/(shop|menu)\/[^/]+/.test(location.pathname);
  const hideFloatingCart = ['/cart', '/checkout', '/order-success'].includes(location.pathname) || isDishDetail;

  // Scroll to top on route change (hash links on Home are handled by the page itself).
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  // Keep viewport background dark charcoal on the storefront (restore on unmount for admin)
  useEffect(() => {
    const prevBg = document.body.style.backgroundColor;
    document.body.style.backgroundColor = '#0d0d0c';
    return () => {
      document.body.style.backgroundColor = prevBg;
    };
  }, []);

  return (
    <WishlistProvider>
      <MotionConfig reducedMotion="user">
        <div className="nh-shell">
          <AnimatePresence>
            {notification && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: -14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.3 }}
                className="nh-toast"
              >
                <CheckCircle2 size={18} />
                <span>{notification.message}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <ShopNavbar />

          <main id="main-content" className={`nh-main ${isHome ? '' : 'nh-main--page'}`}>
            <Outlet />
          </main>

          <Footer />

          {/* Floating Mobile / Quick Checkout Cart Bar */}
          <AnimatePresence>
            {cartCount > 0 && !hideFloatingCart && (
              <motion.div
                className="nh-float-cart"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 24 }}
                transition={{ duration: 0.25 }}
              >
                <div className="nh-float-cart__meta">
                  <span className="nh-float-cart__badge">
                    <ShoppingBag size={14} /> {cartCount}
                  </span>
                  <div>
                    <span className="nh-float-cart__label">
                      {isKhmer ? 'កន្ត្រកអាហាររបស់អ្នក' : 'Your Dining Order'}
                    </span>
                    <strong className="nh-float-cart__total">${Number(cartTotal || 0).toFixed(2)}</strong>
                  </div>
                </div>
                <Link to="/checkout" className="nh-float-cart__cta">
                  {isKhmer ? 'ទូទាត់' : 'Checkout'} <ArrowRight size={14} />
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </MotionConfig>
    </WishlistProvider>
  );
}

export default ShopLayout;
