import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail } from 'lucide-react';
import { settingsService, DEFAULT_SETTINGS } from '../../services/settingsService';
import { useLanguage } from '../../context/LanguageContext';

function Footer() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const { t } = useLanguage();

  useEffect(() => {
    let alive = true;
    settingsService.getSettings().then((s) => { if (alive) setSettings(s); });
    const unsub = settingsService.subscribe((s) => { if (alive) setSettings(s); });
    return () => { alive = false; unsub(); };
  }, []);

  return (
    <footer className="nh-footer">
      <div className="nh-container">
        <div className="nh-footer__grid">
          <div className="nh-footer__brand">
            <Link to="/" className="nh-logo">
              <img src="/img/yeak-logo.png" alt="YEAK" className="nh-logo__mark" />
              <div>
                <span className="nh-logo__word" style={{ display: 'block' }}>{settings.restaurantName}</span>
                <span className="nh-logo__sub">{settings.tagline}</span>
              </div>
            </Link>
            <p>{t('footer.brandDesc')}</p>
            <div className="nh-social" aria-label="Social media">
              <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><i className="fab fa-instagram" /></a>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook"><i className="fab fa-facebook-f" /></a>
              <a href="https://tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok"><i className="fab fa-tiktok" /></a>
              <a href="https://t.me" target="_blank" rel="noreferrer" aria-label="Telegram"><i className="fab fa-telegram-plane" /></a>
            </div>
          </div>

          <div>
            <h4>{t('footer.explore')}</h4>
            <ul>
              <li><Link to="/">{t('nav.home')}</Link></li>
              <li><Link to="/shop">{t('nav.menu')}</Link></li>
              <li><Link to="/location">{t('nav.location')}</Link></li>
              <li><Link to="/about">{t('nav.about')}</Link></li>
              <li><Link to="/contact">{t('nav.contact')}</Link></li>
              <li><Link to="/reservation">{t('nav.reserve')}</Link></li>
            </ul>
          </div>

          <div>
            <h4>{t('footer.hours')}</h4>
            <ul className="nh-footer__hours">
              {settings.openingHours.map((h) => (
                <li key={h.days}><span>{h.days}</span><span>{h.hours}</span></li>
              ))}
            </ul>
          </div>

          <div>
            <h4>{t('footer.visit')}</h4>
            <ul>
              <li style={{ display: 'flex', gap: 10 }}><MapPin size={15} color="#b69a70" style={{ flexShrink: 0, marginTop: 4 }} /> {settings.address}</li>
              <li style={{ display: 'flex', gap: 10 }}><Phone size={15} color="#b69a70" /> <a href={`tel:${settings.telephone.replace(/\s/g, '')}`}>{settings.telephone}</a></li>
              <li style={{ display: 'flex', gap: 10 }}><Mail size={15} color="#b69a70" /> <a href={`mailto:${settings.email}`}>{settings.email}</a></li>
              <li style={{ marginTop: 10 }}><Link to="/reservation" className="nh-link-arrow">{t('footer.reserveLink')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="nh-footer__bottom">
          <span>© {new Date().getFullYear()} {settings.restaurantName} · {settings.tagline}</span>
          <span>{t('footer.allergy')}</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
