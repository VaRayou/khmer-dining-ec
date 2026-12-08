import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, CheckCircle2, Send, ArrowRight, Navigation } from 'lucide-react';
import { settingsService, DEFAULT_SETTINGS } from '../../services/settingsService';
import { useReveal } from '../../hooks/useReveal';
import { useLanguage } from '../../context/LanguageContext';
import KbachTitle from '../../components/restaurant/KbachTitle';

const TOPICS = [
  'Private Dining',
  'Dietary & Allergies',
  'Order Support',
  'Press & Events',
];

const FAQS = [
  {
    q: 'Can the eight-course tasting menu accommodate allergies?',
    a: 'Yes. Please share any allergies or vegetarian/vegan preferences at least 24 hours before service so our kitchen can prepare tailored Khmer kroeung and broths.',
  },
  {
    q: 'Can we book the entire twelve-seat circular table?',
    a: 'Private buyouts of all twelve seats are available Tuesday through Sunday with optional custom wine pairings curated by our sommelier.',
  },
  {
    q: 'What is the dress code for evening service?',
    a: 'Smart casual or evening attire. We recommend arriving 10 minutes before your seating so you can enjoy an aperitif overlooking the river.',
  },
  {
    q: 'How are delivery and pickup orders packaged?',
    a: 'All à la carte dishes are packed in insulated thermal containers with broths, herbs, and dipping sauces separated to preserve texture at home.',
  },
];

function Contact() {
  const { isKhmer, t } = useLanguage();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [sentRef, setSentRef] = useState('');
  const pageRef = useRef(null);

  useEffect(() => {
    let alive = true;
    settingsService.getSettings().then((s) => { if (alive) setSettings(s); });
    const unsub = settingsService.subscribe((s) => { if (alive) setSettings(s); });
    return () => { alive = false; unsub(); };
  }, []);

  useReveal(pageRef, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Please enter your name.';
    if (!formData.email.trim()) errs.email = 'Please enter your email.';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Please enter a valid email.';
    if (!formData.message.trim()) errs.message = 'Please write a short message.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSentRef(`INQ-${String(Date.now()).slice(-6)}`);
      setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
    }, 400);
  };

  return (
    <div ref={pageRef}>
      {/* Editorial Hero */}
      <header className="nh-page-hero" style={{ paddingBottom: 'clamp(44px, 5.5vw, 76px)' }}>
        <div className="nh-container">
          <KbachTitle text="ទំនាក់ទំនងយើងខ្ញុំ" />
          <span className="nh-label" style={{ display: 'block', marginTop: 12 }} data-reveal>
            {isKhmer ? 'សេវាកម្មភ្ញៀវ · ទំនាក់ទំនង' : 'Concierge · Contact'}
          </span>
          <h1 className="nh-h1" data-reveal>
            {isKhmer ? <>ទាក់ទងមកកាន់ <em>ភោជនីយដ្ឋានយើង</em></> : <>Speak with <em>our dining room</em></>}
          </h1>
          <p className="nh-lead" style={{ maxWidth: '58ch' }} data-reveal>
            {isKhmer
              ? 'មិនថាការរៀបចំកម្មវិធីពិសេស ការជម្រាបអំពីអាឡែស៊ី ឬសាកសួរអំពីការកុម្ម៉ង់ ក្រុមការងារយើងខ្ញុំនឹងឆ្លើយតបក្នុងថ្ងៃតែមួយ។'
              : 'Whether arranging a twelve-seat private celebration, sharing dietary requests, or checking an order, our host desk replies within the same service day.'}
          </p>

          <div
            data-reveal-stagger
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 20,
              marginTop: 40,
              paddingTop: 28,
              borderTop: '1px solid var(--nh-line)',
            }}
          >
            <div>
              <span className="nh-label" style={{ display: 'block', marginBottom: 6 }}>{isKhmer ? 'ទូរស័ព្ទ' : 'Telephone'}</span>
              <a href={`tel:${settings.telephone.replace(/\s/g, '')}`} style={{ fontFamily: 'var(--nh-serif)', fontSize: 24, color: 'var(--nh-ivory)' }}>
                {settings.telephone}
              </a>
            </div>
            <div>
              <span className="nh-label" style={{ display: 'block', marginBottom: 6 }}>{isKhmer ? 'អ៊ីមែលភោជនីយដ្ឋាន' : 'Dining Room Email'}</span>
              <a href={`mailto:${settings.email}`} style={{ fontFamily: 'var(--nh-serif)', fontSize: 24, color: 'var(--nh-ivory)' }}>
                {settings.email}
              </a>
            </div>
            <div>
              <span className="nh-label" style={{ display: 'block', marginBottom: 6 }}>{isKhmer ? 'ម៉ោងទទួលភ្ញៀវ' : 'Host Desk Hours'}</span>
              <span style={{ fontFamily: 'var(--nh-serif)', fontSize: 24, color: 'var(--nh-ivory)' }}>
                {isKhmer ? 'អង្គារ – អាទិត្យ · 14:00 – 22:30' : 'Tue – Sun · 14:00 – 22:30'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Contact Grid */}
      <div className="nh-container" style={{ padding: '56px 0 80px' }}>
        <div className="nh-cart">
          <form className="nh-form-card" onSubmit={handleSubmit} noValidate>
            <div className="nh-form-card__title"><i>1</i><h3>{isKhmer ? 'ផ្ញើសារមកកាន់យើងខ្ញុំ' : 'Direct concierge enquiry'}</h3></div>

            {sentRef && (
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '16px 20px', border: '1px solid var(--nh-gold)', background: 'rgba(182, 154, 112, 0.08)', marginBottom: 24, color: 'var(--nh-ivory)', fontSize: 13.5 }}>
                <CheckCircle2 size={18} color="#b69a70" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong style={{ display: 'block', color: 'var(--nh-gold-bright)' }}>Message received · Reference {sentRef}</strong>
                  Our Phnom Penh host desk will reply to your enquiry shortly.
                </div>
              </div>
            )}

            <div style={{ marginBottom: 22 }}>
              <span className="nh-input-label">Enquiry topic</span>
              <div className="nh-chips" role="radiogroup" aria-label="Enquiry topic">
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={topic === t}
                    className={`nh-chip ${topic === t ? 'is-on' : ''}`}
                    onClick={() => setTopic(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="nh-form-grid">
              <div>
                <label className="nh-input-label" htmlFor="c-name">Full name *</label>
                <input id="c-name" name="name" className="nh-input" value={formData.name} onChange={handleChange} placeholder="Your name" />
                {errors.name && <span className="nh-err">{errors.name}</span>}
              </div>
              <div>
                <label className="nh-input-label" htmlFor="c-email">Email *</label>
                <input id="c-email" name="email" type="email" className="nh-input" value={formData.email} onChange={handleChange} placeholder="name@example.com" />
                {errors.email && <span className="nh-err">{errors.email}</span>}
              </div>
              <div>
                <label className="nh-input-label" htmlFor="c-phone">Telephone (optional)</label>
                <input id="c-phone" name="phone" type="tel" className="nh-input" value={formData.phone} onChange={handleChange} placeholder="+855 12 345 678" />
              </div>
              <div>
                <label className="nh-input-label" htmlFor="c-subject">Subject (optional)</label>
                <input id="c-subject" name="subject" className="nh-input" value={formData.subject} onChange={handleChange} placeholder={`${topic} enquiry`} />
              </div>
              <div className="is-wide">
                <label className="nh-input-label" htmlFor="c-message">Message *</label>
                <textarea id="c-message" name="message" className="nh-textarea" rows={5} value={formData.message} onChange={handleChange} placeholder="Share your preferred date, guest count, dietary notes, or order reference…" />
                {errors.message && <span className="nh-err">{errors.message}</span>}
              </div>
            </div>

            <button type="submit" className="nh-btn nh-btn--gold" style={{ marginTop: 26 }} disabled={loading}>
              <Send size={14} /> {loading ? (isKhmer ? 'កំពុងផ្ញើ…' : 'Sending…') : (isKhmer ? 'ផ្ញើសារឥឡូវនេះ' : 'Send to concierge')}
            </button>
          </form>

          {/* Right Hospitality Sidebar */}
          <aside className="nh-summary">
            <span className="nh-label">{isKhmer ? 'មាត់ទន្លេភ្នំពេញ' : 'Phnom Penh Riverside'}</span>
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

            <Link to="/location" className="nh-btn nh-btn--block" style={{ marginTop: 10 }}>
              <Navigation size={14} /> {isKhmer ? 'មើលផែនទី និងការមកដល់' : 'View map & arrival'}
            </Link>
            <Link to="/reservation" className="nh-btn nh-btn--gold nh-btn--block">
              {t('nav.reserve')} <ArrowRight size={14} />
            </Link>
          </aside>
        </div>
      </div>

      {/* Dining Room FAQ */}
      <section className="nh-section" style={{ borderTop: '1px solid var(--nh-line)', paddingTop: 72 }}>
        <div className="nh-container">
          <div className="nh-section-head">
            <div data-reveal>
              <span className="nh-label">{isKhmer ? 'ព័ត៌មានសម្រាប់ភ្ញៀវ' : 'Guest Notes'}</span>
              <h2 className="nh-h2">{isKhmer ? <>សំណួរដែលសួរ <em>ជាញឹកញាប់</em></> : <>Before <em>you arrive</em></>}</h2>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 22 }} data-reveal-stagger>
            {FAQS.map((item) => (
              <article key={item.q} className="nh-form-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h3 style={{ fontFamily: 'var(--nh-serif)', fontSize: 24, fontWeight: 400, margin: 0, color: 'var(--nh-ivory)' }}>
                  {item.q}
                </h3>
                <p className="nh-muted" style={{ fontSize: 13.5, lineHeight: 1.7, margin: 0 }}>{item.a}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Contact;
