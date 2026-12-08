import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Users, Sparkles, Compass, Crown, Clock } from 'lucide-react';
import { reservationService } from '../../services/reservationService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import KbachTitle from '../../components/restaurant/KbachTitle';

const today = () => new Date().toISOString().slice(0, 10);
const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

const TIME_SLOTS = ['17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30'];

const DINING_ZONES = [
  {
    id: 'walnut-table',
    name: '12-Seat Walnut Table',
    nameKh: 'តុឈើវ៉ាល់ណាត់',
    capacity: 12,
    icon: Sparkles,
    desc: 'Our signature circular tasting table directly facing the open pass.',
  },
  {
    id: 'mekong-terrace',
    name: 'Mekong Riverfront Terrace',
    nameKh: 'រានហាលមាត់ទន្លេមេគង្គ',
    capacity: 16,
    icon: Compass,
    desc: 'Candlelit river-breeze seating overlooking Sisowath Quay.',
  },
  {
    id: 'angkor-salon',
    name: 'Private Angkor Salon',
    nameKh: 'បន្ទប់ឯកជនអង្គរ',
    capacity: 10,
    icon: Crown,
    desc: 'Secluded silk-draped room for private tastings and celebrations.',
  },
];

function Reservation() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [existing, setExisting] = useState([]);
  const [form, setForm] = useState(() => {
    const qZone = params.get('zone');
    const qTime = params.get('time');
    const qGuests = Number(params.get('guests'));
    const qSeats = params.get('seats') || params.get('seat') || '';
    const parsedSeats = qSeats
      ? qSeats.split(',').map((s) => String(s).trim().padStart(2, '0')).filter(Boolean)
      : [];
    const validZone = DINING_ZONES.some((z) => z.id === qZone) ? qZone : 'walnut-table';
    const validTime = TIME_SLOTS.includes(qTime) ? qTime : '19:30';
    const validGuests = Number.isFinite(qGuests) && qGuests >= 1 && qGuests <= 12 ? qGuests : (parsedSeats.length || 2);
    return {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      date: tomorrow(),
      time: validTime,
      guests: validGuests,
      zone: validZone,
      seats: parsedSeats,
      experience: location.state?.experience || 'tasting',
      notes: parsedSeats.length ? `Preferred chairs: #${parsedSeats.join(', #')}` : '',
    };
  });
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    reservationService.getReservations().then((list) => {
      if (alive && Array.isArray(list)) setExisting(list);
    });
    return () => { alive = false; };
  }, []);

  const selectedZone = useMemo(
    () => DINING_ZONES.find((z) => z.id === form.zone) || DINING_ZONES[0],
    [form.zone]
  );

  // Compute remaining seats per time slot for the chosen date & dining zone
  const slotAvailability = useMemo(() => {
    const map = {};
    TIME_SLOTS.forEach((slot) => {
      const booked = existing
        .filter((r) => {
          const status = (r.status || '').toLowerCase();
          if (status === 'cancelled' || status === 'completed') return false;
          const rZone = r.zone || 'walnut-table';
          return r.date === form.date && r.time === slot && rZone === form.zone;
        })
        .reduce((sum, r) => sum + (Number(r.guests) || 0), 0);
      map[slot] = Math.max(0, selectedZone.capacity - booked);
    });
    return map;
  }, [existing, form.date, form.zone, selectedZone.capacity]);

  const seatsLeftForSelected = slotAvailability[form.time] ?? selectedZone.capacity;

  const set = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((x) => ({ ...x, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Please enter your name.';
    if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Please enter a valid email.';
    if (!form.phone.trim()) errs.phone = 'A telephone number is required.';
    if (!form.date) errs.date = 'Please choose a date.';
    else if (form.date < today()) errs.date = 'Please choose a future date.';
    const g = Number(form.guests);
    if (!g || g < 1 || g > selectedZone.capacity) {
      errs.guests = `This dining zone seats 1 to ${selectedZone.capacity} guests.`;
    } else if (g > seatsLeftForSelected) {
      errs.time = `Only ${seatsLeftForSelected} seat${seatsLeftForSelected === 1 ? '' : 's'} left at ${form.time} in ${selectedZone.name}. Please choose another slot or zone.`;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    const record = await reservationService.createReservation({
      ...form,
      guests: Number(form.guests),
    });
    setExisting((prev) => [record, ...prev]);
    setDone(record);
    setBusy(false);
  };

  if (done) {
    const zoneLabel = DINING_ZONES.find((z) => z.id === (done.zone || form.zone))?.name || selectedZone.name;
    return (
      <div className="nh-container">
        <div className="nh-success">
          <CheckCircle2 size={54} color="#b69a70" />
          <span className="nh-label" style={{ display: 'block', marginTop: 24 }}>Request received</span>
          <h1 className="nh-h1" style={{ fontSize: 'clamp(40px, 6vw, 72px)', margin: '14px 0 18px' }}>See you <em>soon</em></h1>
          <p className="nh-lead" style={{ margin: '0 auto' }}>
            Reference <b>{done.id}</b> · {done.guests} guest{done.guests > 1 ? 's' : ''} in <b>{zoneLabel}</b>
            {Array.isArray(done.seats) && done.seats.length > 0 ? <> (Chairs <b>#{done.seats.join(', #')}</b>)</> : null}{' '}
            on {done.date} at {done.time}. We will confirm by email shortly.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 32 }}>
            <Link to="/account" className="nh-btn nh-btn--gold">View my bookings</Link>
            <Link to="/" className="nh-btn">Back home</Link>
          </div>
        </div>
      </div>
    );
  }

  const err = (n) => errors[n] && <span className="nh-err" role="alert">{errors[n]}</span>;

  return (
    <div>
      <header className="nh-page-hero">
        <div className="nh-container">
          <KbachTitle text="កក់តុអាហារ" />
          <span className="nh-label" style={{ display: 'block', marginTop: 12 }}>{t('res.label')}</span>
          <h1 className="nh-h1">{t('res.title')} <em>{t('res.titleEm')}</em></h1>
          <p className="nh-lead">Choose your dining room, check live seat availability, and join us for an unhurried Khmer evening along Sisowath Quay.</p>
        </div>
      </header>

      <div className="nh-container" style={{ padding: '48px 0 110px', maxWidth: 960 }}>
        {/* Live Selected Table & Chairs Detail Banner (from Homepage Spinning Table) */}
        <div
          style={{
            marginBottom: 22,
            padding: '18px 22px',
            borderRadius: 16,
            border: '1px solid rgba(212, 181, 124, 0.35)',
            background: 'linear-gradient(135deg, rgba(212, 181, 124, 0.1) 0%, rgba(20, 19, 18, 0.85) 100%)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div>
            <span style={{ display: 'block', fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#d4b57c', fontWeight: 700, marginBottom: 4 }}>
              Selected Table Summary
            </span>
            <div style={{ fontSize: 16, color: '#f5f1e9', fontWeight: 600 }}>
              {selectedZone.name} · {form.guests} {Number(form.guests) === 1 ? 'Guest' : 'Guests'} · {form.time}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 8 }}>
              {Array.isArray(form.seats) && form.seats.length > 0 ? (
                form.seats.map((s) => (
                  <span
                    key={s}
                    style={{
                      padding: '3px 10px',
                      borderRadius: 999,
                      background: 'rgba(212, 181, 124, 0.2)',
                      border: '1px solid rgba(212, 181, 124, 0.5)',
                      color: '#f5f1e9',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    Chair #{s}
                  </span>
                ))
              ) : (
                <span style={{ fontSize: 12, color: '#b5ada0' }}>Host will assign the best seats in {selectedZone.name}</span>
              )}
              <span style={{ fontSize: 12, color: '#d4b57c', marginLeft: 4 }}>
                · Est. ${(Number(form.guests || 2) * (form.experience === 'pairing' ? 226 : form.experience === 'tasting' ? 148 : 65)).toLocaleString()}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/#reservation" className="nh-btn nh-btn--sm">
              Change Chairs
            </Link>
            {user ? (
              <span style={{ fontSize: 11.5, color: '#34d399', padding: '6px 12px', borderRadius: 999, background: 'rgba(52, 211, 153, 0.1)', border: '1px solid rgba(52, 211, 153, 0.3)' }}>
                Signed in as {user.name}
              </span>
            ) : (
              <Link to="/login" style={{ fontSize: 12, color: '#d4b57c', textDecoration: 'underline' }}>
                Sign in to save to My Account
              </Link>
            )}
          </div>
        </div>

        <form className="nh-form-card" onSubmit={submit} noValidate>
          {/* Step 1: Dining Zone Selector */}
          <div style={{ marginBottom: 32 }}>
            <span className="nh-input-label" style={{ marginBottom: 12 }}>{t('res.step1')}</span>
            <div className="nh-zones" role="radiogroup" aria-label="Dining zone">
              {DINING_ZONES.map((zone) => {
                const Icon = zone.icon;
                const active = form.zone === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`nh-zone ${active ? 'is-on' : ''}`}
                    onClick={() => setForm((f) => ({ ...f, zone: zone.id }))}
                  >
                    <div className="nh-zone__top">
                      <Icon size={18} />
                      <span className="nh-zone__cap"><Users size={12} /> Up to {zone.capacity}</span>
                    </div>
                    <strong className="nh-zone__name">{zone.name}</strong>
                    <span className="nh-card__kh">{zone.nameKh}</span>
                    <p className="nh-zone__desc">{zone.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Date, Guests & Live Time Slots */}
          <div style={{ marginBottom: 32 }}>
            <span className="nh-input-label" style={{ marginBottom: 12 }}>{t('res.step2')}</span>
            <div className="nh-form-grid" style={{ marginBottom: 18 }}>
              <div>
                <label className="nh-input-label" htmlFor="date">Date *</label>
                <input id="date" name="date" type="date" min={today()} className="nh-input" value={form.date} onChange={set} />
                {err('date')}
              </div>
              <div>
                <label className="nh-input-label" htmlFor="guests">Guests *</label>
                <input id="guests" name="guests" type="number" min="1" max={selectedZone.capacity} className="nh-input" value={form.guests} onChange={set} />
                {err('guests')}
              </div>
            </div>

            <div className="nh-slots" role="radiogroup" aria-label="Evening seating time">
              {TIME_SLOTS.map((slot) => {
                const left = slotAvailability[slot] ?? selectedZone.capacity;
                const enough = left >= (Number(form.guests) || 1);
                const active = form.time === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={!enough}
                    className={`nh-slot ${active ? 'is-on' : ''} ${!enough ? 'is-full' : ''}`}
                    onClick={() => {
                      setForm((f) => ({ ...f, time: slot }));
                      if (errors.time) setErrors((x) => ({ ...x, time: '' }));
                    }}
                  >
                    <span className="nh-slot__time"><Clock size={12} /> {slot}</span>
                    <span className={`nh-slot__seats ${left <= 4 && left > 0 ? 'is-low' : ''}`}>
                      {left === 0 ? 'Full' : `${left} seats left`}
                    </span>
                  </button>
                );
              })}
            </div>
            {err('time')}
          </div>

          {/* Step 3: Guest Details */}
          <div>
            <span className="nh-input-label" style={{ marginBottom: 12 }}>{t('res.step3')}</span>
            <div className="nh-form-grid">
              <div><label className="nh-input-label" htmlFor="name">Name *</label><input id="name" name="name" className="nh-input" value={form.name} onChange={set} />{err('name')}</div>
              <div><label className="nh-input-label" htmlFor="email">Email *</label><input id="email" name="email" type="email" className="nh-input" value={form.email} onChange={set} />{err('email')}</div>
              <div><label className="nh-input-label" htmlFor="phone">Telephone *</label><input id="phone" name="phone" type="tel" className="nh-input" value={form.phone} onChange={set} />{err('phone')}</div>
              <div>
                <label className="nh-input-label" htmlFor="experience">Experience</label>
                <select id="experience" name="experience" className="nh-select" value={form.experience} onChange={set}>
                  <option value="tasting">Eight-course tasting menu ($148)</option>
                  <option value="pairing">Tasting menu with wine pairing ($226)</option>
                  <option value="alacarte">À la carte dining</option>
                </select>
              </div>
              <div className="is-wide">
                <label className="nh-input-label" htmlFor="notes">Notes</label>
                <textarea id="notes" name="notes" className="nh-textarea" value={form.notes} onChange={set} placeholder="Allergies, celebrations, seating wishes…" />
              </div>
            </div>
          </div>

          <button type="submit" className="nh-btn nh-btn--gold" style={{ marginTop: 28 }} disabled={busy}>
            {busy ? 'Sending…' : `${t('res.submit')} · ${selectedZone.name}`}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Reservation;
