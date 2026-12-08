import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/restaurant.css';

function NotFound() {
  return (
    <div className="nh-shell" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '80px 24px' }}>
      <span className="nh-label">404</span>
      <h1 className="nh-h1" style={{ marginTop: 16 }}>Table not <em>found</em></h1>
      <p className="nh-lead" style={{ margin: '20px auto 32px' }}>
        The page you are looking for has moved or is no longer on tonight&apos;s menu.
      </p>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link to="/" className="nh-btn nh-btn--gold">Return home</Link>
        <Link to="/shop" className="nh-btn">Explore the menu</Link>
      </div>
    </div>
  );
}

export default NotFound;
