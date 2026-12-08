import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import '../../styles/restaurant.css';

const SLIDE_EASE = [0.65, 0, 0.35, 1];
const ORBIT_DISHES = [
  { src: '/img/menu/khmer-01.jpg', angle: 0 },
  { src: '/img/menu/khmer-02.jpg', angle: 120 },
  { src: '/img/menu/khmer-09.jpg', angle: 240 },
];

function AuthPage({ initialMode = 'sign-in' }) {
  const [mode, setMode] = useState(initialMode);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [name, setName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isSignUp = mode === 'sign-up';

  useEffect(() => {
    if (location.pathname === '/register') setMode('sign-up');
    else if (location.pathname === '/login') setMode('sign-in');
  }, [location.pathname]);

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setSuccess('');
    // Update URL cleanly without unmounting <Login>/<Register>, so the overlay glides smoothly both ways
    window.history.replaceState(null, '', next === 'sign-up' ? '/register' : '/login');
  };

  const quickFill = (role) => {
    if (isSignUp) switchMode('sign-in');
    setError('');
    if (role === 'admin') {
      setIdentifier('admin@example.com');
      setPassword('admin123');
    } else {
      setIdentifier('user@example.com');
      setPassword('user123');
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!identifier.trim() || !password) {
      setError('Please enter both your email/username and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await login(identifier.trim(), password);
      if (res.success) {
        setSuccess('Welcome back to YEAK.');
        const role = (res.user?.role || 'customer').toLowerCase();
        const dest = location.state?.from?.pathname
          || (role === 'admin' || role === 'staff' ? '/admin/dashboard' : role === 'driver' ? '/admin/orders' : '/');
        setTimeout(() => navigate(dest, { replace: true }), 350);
      } else {
        setError(res.message || 'Invalid credentials.');
      }
    } catch {
      setError('Sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!name.trim()) { setError('Please enter your full name.'); return; }
    if (!/\S+@\S+\.\S+/.test(regEmail)) { setError('Please enter a valid email address.'); return; }
    if (regPassword.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (regPassword !== regConfirm) { setError('Passwords do not match.'); return; }

    setLoading(true);
    try {
      const res = await register({ name: name.trim(), username: name.trim(), email: regEmail.trim(), password: regPassword });
      if (res.success) {
        setSuccess('Account created. Welcome to YEAK.');
        setTimeout(() => navigate('/', { replace: true }), 400);
      } else {
        setError(res.message || 'Could not create account.');
      }
    } catch {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MotionConfig reducedMotion="never">
      <div className="nh-shell nh-auth">
      {/* Floating top navigation */}
      <div className="nh-auth__topbar">
        <Link to="/" className="nh-logo">
          <img src="/img/yeak-logo.png" alt="YEAK" className="nh-logo__mark" />
          <span className="nh-logo__word">YEAK</span>
        </Link>
        <Link to="/" className="nh-pill-subtle">
          <ArrowLeft size={13} /> Back to dining room
        </Link>
      </div>

      {/* Main animated split stage */}
      <div className={`nh-auth__stage ${isSignUp ? 'is-signup' : 'is-signin'}`}>
        {/* LEFT SLOT: Sign-Up Form (revealed when overlay glides right) */}
        <motion.div
          className="nh-auth__pane nh-auth__pane--left"
          animate={{
            opacity: isSignUp ? 1 : 0,
            x: isSignUp ? 0 : -40,
            pointerEvents: isSignUp ? 'auto' : 'none',
          }}
          transition={{ duration: 0.7, ease: SLIDE_EASE }}
        >
          <div className="nh-auth__card">
            <span className="nh-label">Guest Registration</span>
            <h2 className="nh-h2" style={{ fontSize: 'clamp(34px, 3.6vw, 48px)', margin: '8px 0 6px' }}>
              Create your <em>account</em>
            </h2>
            <p className="nh-muted" style={{ fontSize: 13.5, margin: '0 0 22px' }}>
              Reserve seats at our twelve-guest walnut table and track live kitchen orders.
            </p>

            {isSignUp && error && (
              <div role="alert" className="nh-auth__alert nh-auth__alert--err">
                <AlertCircle size={15} /> {error}
              </div>
            )}
            {isSignUp && success && (
              <div role="status" className="nh-auth__alert nh-auth__alert--ok">
                <CheckCircle2 size={15} /> {success}
              </div>
            )}

            <form onSubmit={handleSignUp} style={{ display: 'grid', gap: 14 }} noValidate>
              <div>
                <label className="nh-input-label" htmlFor="reg-name">Full name</label>
                <div className="nh-field"><User size={15} /><input id="reg-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" /></div>
              </div>
              <div>
                <label className="nh-input-label" htmlFor="reg-email">Email</label>
                <div className="nh-field"><Mail size={15} /><input id="reg-email" type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="name@example.com" /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="nh-input-label" htmlFor="reg-pwd">Password</label>
                  <div className="nh-field"><Lock size={15} /><input id="reg-pwd" type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Min 6 chars" /></div>
                </div>
                <div>
                  <label className="nh-input-label" htmlFor="reg-confirm">Confirm</label>
                  <div className="nh-field"><Lock size={15} /><input id="reg-confirm" type="password" value={regConfirm} onChange={(e) => setRegConfirm(e.target.value)} placeholder="Repeat" /></div>
                </div>
              </div>
              <button type="submit" className="nh-btn nh-btn--gold nh-btn--block" disabled={loading} style={{ marginTop: 8 }}>
                {loading ? 'Creating account…' : 'Create guest account'}
              </button>
              <p className="nh-auth__mobile-switch">
                Already have an account?{' '}
                <button type="button" onClick={() => switchMode('sign-in')}>Sign in</button>
              </p>
            </form>
          </div>
        </motion.div>

        {/* RIGHT SLOT: Sign-In Form (revealed when overlay sits on left) */}
        <motion.div
          className="nh-auth__pane nh-auth__pane--right"
          animate={{
            opacity: !isSignUp ? 1 : 0,
            x: !isSignUp ? 0 : 40,
            pointerEvents: !isSignUp ? 'auto' : 'none',
          }}
          transition={{ duration: 0.7, ease: SLIDE_EASE }}
        >
          <div className="nh-auth__card">
            <span className="nh-label">Member &amp; Staff Portal</span>
            <h2 className="nh-h2" style={{ fontSize: 'clamp(34px, 3.6vw, 48px)', margin: '8px 0 6px' }}>
              Sign in to <em>YEAK</em>
            </h2>
            <p className="nh-muted" style={{ fontSize: 13.5, margin: '0 0 22px' }}>
              Access your dining history, table bookings, or the restaurant console.
            </p>

            {!isSignUp && error && (
              <div role="alert" className="nh-auth__alert nh-auth__alert--err">
                <AlertCircle size={15} /> {error}
              </div>
            )}
            {!isSignUp && success && (
              <div role="status" className="nh-auth__alert nh-auth__alert--ok">
                <CheckCircle2 size={15} /> {success}
              </div>
            )}

            <form onSubmit={handleSignIn} style={{ display: 'grid', gap: 16 }} noValidate>
              <div>
                <label className="nh-input-label" htmlFor="auth-id">Email or username</label>
                <div className="nh-field">
                  <Mail size={15} />
                  <input id="auth-id" type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="admin@example.com" autoComplete="username" />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label className="nh-input-label" htmlFor="auth-pwd" style={{ margin: 0 }}>Password</label>
                  <Link to="/forgot-password" style={{ fontSize: 12, color: 'var(--nh-gold-bright)' }}>Forgot password?</Link>
                </div>
                <div className="nh-field">
                  <Lock size={15} />
                  <input id="auth-pwd" type={showPwd ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPwd((v) => !v)} style={{ background: 'none', border: 0, color: 'var(--nh-gray)', cursor: 'pointer' }} aria-label="Toggle password visibility">
                    {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="nh-btn nh-btn--gold nh-btn--block" disabled={loading} style={{ marginTop: 4 }}>
                {loading ? 'Signing in…' : 'Sign in'}
              </button>

              <div style={{ borderTop: '1px solid var(--nh-line)', paddingTop: 16, marginTop: 4 }}>
                <span className="nh-label" style={{ display: 'block', marginBottom: 10, fontSize: 10 }}>Quick demo access</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <button type="button" className="nh-btn nh-btn--ghost nh-btn--sm" onClick={() => quickFill('admin')}>
                    Admin Demo
                  </button>
                  <button type="button" className="nh-btn nh-btn--ghost nh-btn--sm" onClick={() => quickFill('customer')}>
                    Guest Demo
                  </button>
                </div>
              </div>

              <p className="nh-auth__mobile-switch">
                New to YEAK?{' '}
                <button type="button" onClick={() => switchMode('sign-up')}>Create an account</button>
              </p>
            </form>
          </div>
        </motion.div>

        {/* SWEEPING LUXURY WALNUT OVERLAY PANEL (slides smoothly between left & right) */}
        <motion.div
          className="nh-auth__overlay"
          animate={{ x: isSignUp ? '100%' : '0%' }}
          transition={{ duration: 0.9, ease: SLIDE_EASE }}
        >
          <div className="nh-auth__overlay-inner">
            {/* Spinning miniature walnut platter with 3 Khmer stoneware bowls */}
            <motion.div
              className="nh-auth__platter"
              animate={{ rotate: isSignUp ? 120 : 0 }}
              transition={{ duration: 1.05, ease: SLIDE_EASE }}
              aria-hidden="true"
            >
              <img src="/img/menu/table-photo.jpg" alt="" className="nh-auth__platter-wood" />
              <span className="nh-auth__platter-ring" />
              {ORBIT_DISHES.map((d) => {
                const rad = (d.angle * Math.PI) / 180;
                const x = Math.cos(rad) * 76;
                const y = Math.sin(rad) * 76;
                return (
                  <span
                    key={d.src}
                    className="nh-auth__platter-bowl"
                    style={{ transform: `translate(${x}px, ${y}px)` }}
                  >
                    <img src={d.src} alt="" />
                  </span>
                );
              })}
            </motion.div>

            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.45, ease: [0.22, 0.8, 0.24, 1] }}
                className="nh-auth__overlay-copy"
              >
                <span className="nh-label">Modern Khmer Fine Dining</span>
                <h1 className="nh-h2" style={{ fontSize: 'clamp(34px, 3.6vw, 52px)', margin: '12px 0 14px' }}>
                  {isSignUp ? <>Already seated <em>with us?</em></> : <>New to <em>our table?</em></>}
                </h1>
                <p className="nh-lead" style={{ margin: '0 auto 28px', textAlign: 'center', fontSize: 14.5 }}>
                  {isSignUp
                    ? 'Sign in with your guest or staff account to view live orders and evening table bookings.'
                    : 'Create a guest account to save favourite Khmer dishes, book our eight-course tasting table, and track deliveries.'}
                </p>
                <button
                  type="button"
                  className="nh-btn nh-btn--gold"
                  onClick={() => switchMode(isSignUp ? 'sign-in' : 'sign-up')}
                >
                  {isSignUp ? 'Sign in instead' : 'Create an account'} <ArrowRight size={14} />
                </button>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
    </MotionConfig>
  );
}

export default AuthPage;
