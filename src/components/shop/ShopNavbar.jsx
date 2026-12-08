import React, { useState, useEffect } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  LogOut,
  Sliders,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useLanguage } from "../../context/LanguageContext";
import SearchModal from "./SearchModal";
import CartDrawer from "./CartDrawer";

const NAV_LINKS = [
  { key: "nav.home", label: "Home", to: "/", end: true },
  { key: "nav.menu", label: "Our Menu", to: "/shop" },
  { key: "nav.location", label: "Location", to: "/location" },
  { key: "nav.about", label: "About", to: "/about" },
  { key: "nav.contact", label: "Contact", to: "/contact" },
];

function ShopNavbar() {
  const { user, isAuthenticated, isAdmin, isStaff, isDriver, logout } =
    useAuth();
  const { cartCount, restaurantSettings } = useCart();
  const { count: wishCount } = useWishlist();
  const { lang, setLang, t } = useLanguage();
  const [isScrolled, setIsScrolled] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";
  const solid = !isHome || isScrolled;

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [location.pathname]);

  useEffect(() => {
    setDrawer(false);
    setMenuOpen(false);
    setCartOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawer]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/login");
  };

  const linkClass =
    (link) =>
    ({ isActive }) => {
      if (link.hash)
        return location.pathname === "/" && location.hash === link.to.slice(1)
          ? "is-active"
          : "";
      if (link.to === "/") return isActive && !location.hash ? "is-active" : "";
      return isActive ? "is-active" : "";
    };

  return (
    <>
      <header className={`nh-nav ${solid ? "is-solid" : ""}`}>
        <div className="nh-container nh-nav__inner">
          <Link to="/" className="nh-logo" aria-label="YEAK home">
            <img
              src="/img/yeak-logo.png"
              alt="YEAK"
              className="nh-logo__mark"
            />
            <span className="nh-logo__word">{restaurantSettings?.restaurantName || "YEAK"}</span>
          </Link>

          <nav className="nh-links" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                end={link.end}
                className={linkClass(link)}
              >
                {t(link.key)}
              </NavLink>
            ))}
          </nav>

          <div className="nh-actions">
            <button
              type="button"
              className="nh-icon-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="Search menu (Ctrl+K)"
            >
              <Search size={17} />
            </button>
            <Link
              to="/wishlist"
              className="nh-icon-btn nh-hide-mobile-icon"
              aria-label={`Wishlist (${wishCount})`}
            >
              <Heart size={17} />
              {wishCount > 0 && <span className="nh-badge">{wishCount}</span>}
            </Link>
            <button
              type="button"
              className="nh-icon-btn"
              onClick={() => setCartOpen(true)}
              aria-label={`Cart (${cartCount} items)`}
            >
              <ShoppingBag size={17} />
              {cartCount > 0 && (
                <span className="nh-badge">
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
            </button>

            {isAuthenticated ? (
              <div className="nh-account nh-hide-mobile-icon">
                <button
                  type="button"
                  className="nh-icon-btn"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-label="Account menu"
                  aria-expanded={menuOpen}
                >
                  <User size={17} />
                </button>
                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      className="nh-dropdown"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="nh-dropdown__head">
                        <strong>{user?.name}</strong>
                        <span>{user?.email}</span>
                      </div>
                      <Link to="/account">
                        <User size={14} /> My Account &amp; Orders
                      </Link>
                      {(isAdmin || isStaff || isDriver) && (
                        <Link to="/admin/dashboard">
                          <Sliders size={14} /> Restaurant Dashboard
                        </Link>
                      )}
                      <button type="button" onClick={handleLogout}>
                        <LogOut size={14} /> Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link to="/login" className="nh-icon-btn nh-hide-mobile-icon" aria-label="Sign in">
                <User size={17} />
              </Link>
            )}

            <div className="nh-lang" role="group" aria-label="Language">
              <button
                type="button"
                className={lang === "en" ? "is-on" : ""}
                onClick={() => setLang("en")}
              >
                EN
              </button>
              <button
                type="button"
                className={lang === "km" ? "is-on" : ""}
                onClick={() => setLang("km")}
                lang="km"
              >
                ខ្មែរ
              </button>
            </div>

            <Link to="/reservation" className="nh-nav-cta nh-hide-md">
              {t("nav.reserve")}
            </Link>

            <button
              type="button"
              className="nh-icon-btn nh-burger"
              onClick={() => setDrawer(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {drawer && (
          <motion.div
            className="nh-drawer"
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.35, ease: [0.22, 0.8, 0.24, 1] }}
          >
            <div className="nh-drawer__top">
              <span className="nh-logo__word">{restaurantSettings?.restaurantName || "YEAK"}</span>
              <button
                type="button"
                className="nh-icon-btn"
                onClick={() => setDrawer(false)}
                aria-label="Close menu"
              >
                <X size={22} />
              </button>
            </div>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                to={link.to}
                className="nh-drawer__link"
                onClick={() => setDrawer(false)}
              >
                {link.label} <ArrowUpRight size={22} />
              </Link>
            ))}
            <Link
              to="/reservation"
              className="nh-drawer__link"
              onClick={() => setDrawer(false)}
            >
              Reserve a Table <ArrowUpRight size={22} />
            </Link>
            <Link
              to="/wishlist"
              className="nh-drawer__link"
              onClick={() => setDrawer(false)}
            >
              Saved Dishes{wishCount > 0 ? ` (${wishCount})` : ""} <ArrowUpRight size={22} />
            </Link>
            {(isAdmin || isStaff || isDriver) && (
              <Link
                to="/admin/dashboard"
                className="nh-drawer__link"
                onClick={() => setDrawer(false)}
              >
                Admin Console <ArrowUpRight size={22} />
              </Link>
            )}
            <div className="nh-drawer__foot">
              <Link
                to={isAuthenticated ? "/account" : "/login"}
                className="nh-btn nh-btn--gold nh-btn--block"
                onClick={() => setDrawer(false)}
              >
                {isAuthenticated ? "My Account & Orders" : "Sign In"}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

export default ShopNavbar;
