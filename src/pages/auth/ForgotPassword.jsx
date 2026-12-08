import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, CheckCircle2 } from 'lucide-react';
import '../../styles/restaurant.css';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) { setError('Please enter your email address.'); return; }
    if (!/\S+@\S+\.\S+/.test(email)) { setError('Please enter a valid email address.'); return; }
    setError('');
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 450);
  };

  return (
    <div className="nh-shell" style={{ minHeight: '100vh', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 460 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <Link to="/" className="nh-logo">
          <img src="/img/yeak-logo.png" alt="YEAK" className="nh-logo__mark" />
          <span className="nh-logo__word">YEAK</span>
        </Link>
          <Link to="/login" className="nh-pill-subtle"><ArrowLeft size={13} /> Back to sign in</Link>
        </div>

        <div className="nh-form-card">
          <span className="nh-label">Account Recovery</span>
          <h1 className="nh-h2" style={{ fontSize: 40, margin: '10px 0 12px' }}>Reset <em>password</em></h1>

          {submitted ? (
            <div style={{ paddingTop: 12, display: 'grid', gap: 16 }}>
              <CheckCircle2 size={38} color="#b69a70" />
              <p className="nh-lead" style={{ margin: 0 }}>
                Recovery instructions have been sent to <strong>{email}</strong>.
              </p>
              <Link to="/login" className="nh-btn nh-btn--gold">Return to sign in</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 18, marginTop: 18 }} noValidate>
              <p className="nh-muted" style={{ fontSize: 13.5, margin: 0 }}>
                Enter the email associated with your YEAK guest or staff account.
              </p>
              <div>
                <label className="nh-input-label" htmlFor="reset-email">Email address</label>
                <div className="nh-field">
                  <Mail size={15} />
                  <input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
                </div>
                {error && <span className="nh-err">{error}</span>}
              </div>
              <button type="submit" className="nh-btn nh-btn--gold nh-btn--block" disabled={loading}>
                {loading ? 'Sending…' : 'Send recovery link'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
