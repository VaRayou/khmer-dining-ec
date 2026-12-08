import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Navigation, Car, ArrowRight } from 'lucide-react';
import { settingsService, DEFAULT_SETTINGS } from '../../services/settingsService';
import { useLanguage } from '../../context/LanguageContext';
import KbachTitle from '../../components/restaurant/KbachTitle';

function Location() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const { isKhmer, t } = useLanguage();

  useEffect(() => {
    let alive = true;
    settingsService.getSettings().then((s) => { if (alive) setSettings(s); });
    const unsub = settingsService.subscribe((s) => { if (alive) setSettings(s); });
    return () => { alive = false; unsub(); };
  }, []);

  const mapQuery = encodeURIComponent(settings.address || '48 Sisowath Quay, Phnom Penh, Cambodia');

  return (
    <div>
      <header className="nh-page-hero">
        <div className="nh-container">
          <KbachTitle text="ទីតាំងភោជនីយដ្ឋាន" />
          <span className="nh-label" style={{ display: 'block', marginTop: 12 }}>
            {isKhmer ? 'ទីតាំង និងការមកដល់' : 'Location & Arrival'}
          </span>
          <h1 className="nh-h1">
            {isKhmer ? <>ស្វែងរក <em>ភោជនីយដ្ឋានយើង</em></> : <>Find <em>our table</em></>}
          </h1>
          <p className="nh-lead">
            {isKhmer
              ? 'ស្ថិតនៅតាមបណ្ដោយមាត់ទន្លេមេគង្គ វិថីស៊ីសុវត្ថិ ក្នុងខណ្ឌដូនពេញ រាជធានីភ្នំពេញ។'
              : 'Set along the Mekong riverfront on Sisowath Quay in the heart of Daun Penh, Phnom Penh.'}
          </p>
        </div>
      </header>

      <div className="nh-container" style={{ padding: '56px 0 110px' }}>
        <div className="nh-cart">
          {/* Interactive Map */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div style={{ border: '1px solid var(--nh-line-strong)', overflow: 'hidden', background: '#11100e', minHeight: 460 }}>
              <iframe
                title="YEAK Location Map"
                src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
                width="100%"
                height="480"
                style={{ border: 0, display: 'block', filter: 'grayscale(0.35) contrast(1.05)' }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="nh-form-card">
              <div className="nh-form-card__title"><i>i</i><h3>{isKhmer ? 'ការមកដល់ និងចំណតរថយន្ត' : 'Arrival & Parking'}</h3></div>
              <div className="nh-form-grid">
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <Car size={18} color="#b69a70" style={{ flexShrink: 0, marginTop: 3 }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>
                      {isKhmer ? 'សេវាចតរថយន្ត និងច្រកមាត់ទន្លេ' : 'Valet & Riverfront Drop-Off'}
                    </strong>
                    <p className="nh-muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
                      {isKhmer
                        ? 'មានសេវាចតរថយន្តឥតគិតថ្លៃចាប់ពីម៉ោង ១៧:០០ នៅមុខច្រកចូលវិថីស៊ីសុវត្ថិរបស់យើង។'
                        : 'Complimentary valet parking is available from 17:00 directly outside our Sisowath Quay entrance.'}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <Navigation size={18} color="#b69a70" style={{ flexShrink: 0, marginTop: 3 }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>
                      {isKhmer ? 'ទីសម្គាល់ក្បែរនោះ' : 'Landmarks'}
                    </strong>
                    <p className="nh-muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
                      {isKhmer
                        ? 'ចម្ងាយត្រឹម ៥ នាទីភាគខាងជើងព្រះបរមរាជវាំង និងសារមន្ទីរជាតិ មើលឃើញចតុមុខ។'
                        : '5 minutes north of the Royal Palace and National Museum, overlooking the Tonle Sap & Mekong confluence.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Info Card */}
          <aside className="nh-summary">
            <h3>{settings.restaurantName}</h3>
            <div className="nh-sum-row" style={{ alignItems: 'flex-start' }}>
              <MapPin size={16} color="#b69a70" style={{ flexShrink: 0, marginTop: 3 }} />
              <span>{settings.address}</span>
            </div>
            <div className="nh-sum-row">
              <Phone size={16} color="#b69a70" />
              <a href={`tel:${settings.telephone.replace(/\s/g, '')}`}>{settings.telephone}</a>
            </div>
            <div className="nh-sum-row">
              <Mail size={16} color="#b69a70" />
              <a href={`mailto:${settings.email}`}>{settings.email}</a>
            </div>

            <div style={{ borderTop: '1px solid var(--nh-line)', paddingTop: 16, marginTop: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Clock size={15} color="#b69a70" />
                <span className="nh-label">{t('footer.hours')}</span>
              </div>
              <ul className="nh-footer__hours" style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8, fontSize: 13 }}>
                {settings.openingHours.map((h) => (
                  <li key={h.days}><span>{h.days}</span><span>{h.hours}</span></li>
                ))}
              </ul>
            </div>

            <a
              href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
              target="_blank"
              rel="noreferrer"
              className="nh-btn nh-btn--block"
              style={{ marginTop: 10 }}
            >
              <Navigation size={14} /> {isKhmer ? 'បើកក្នុង Google Maps' : 'Open in Google Maps'}
            </a>
            <Link to="/reservation" className="nh-btn nh-btn--gold nh-btn--block">
              {t('nav.reserve')} <ArrowRight size={14} />
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default Location;
