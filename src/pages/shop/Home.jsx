import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ShoppingBag, Clock, MapPin, Star, Sparkles } from 'lucide-react';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import { reservationService } from '../../services/reservationService';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { useReveal } from '../../hooks/useReveal';
import TastingTable from '../../components/restaurant/TastingTable';
import ProductCard from '../../components/shop/ProductCard';
import { COURSE_COUNT } from '../../data/demoMenu';

/** Pick the 8 tasting stages: dishes flagged with a course number, then fill from the rest. */
const buildCourses = (dishes) => {
  const withCourse = dishes.filter((d) => d.course).sort((a, b) => a.course - b.course);
  const rest = dishes.filter((d) => !d.course);
  return [...withCourse, ...rest].slice(0, COURSE_COUNT);
};

const RESERVE_ZONES = [
  { id: 'walnut-table', label: 'Walnut Table', labelKh: 'តុឈើវ៉ាល់ណាត់', capacity: 12 },
  { id: 'mekong-terrace', label: 'Mekong Terrace', labelKh: 'រានហាលមេគង្គ', capacity: 12 },
  { id: 'angkor-salon', label: 'Angkor Salon', labelKh: 'បន្ទប់អង្គរ', capacity: 12 },
];
const RESERVE_TIMES = ['18:00', '19:30', '20:30'];

function Home() {
  const [dishes, setDishes] = useState(() => productService.getCachedProducts());
  const [categories, setCategories] = useState(() => categoryService.getCachedCategories());
  const [reservations, setReservations] = useState([]);
  const [reserveZone, setReserveZone] = useState('walnut-table');
  const [reserveTime, setReserveTime] = useState('19:30');
  const [selectedSeats, setSelectedSeats] = useState([4, 5]);
  const [focusSeat, setFocusSeat] = useState(4);
  // Cumulative shortest-path rotation so Chair 04 starts at 9 o'clock (facing the Reserve CTA)
  const [tableRotation, setTableRotation] = useState(180);
  const { addToCart } = useCart();
  const { isKhmer, t, translateDish, translateCategory } = useLanguage();

  const spinToSeat = (seatNum) => {
    setFocusSeat(seatNum);
    const desired = -((seatNum - 1) * 30) - 90;
    setTableRotation((prev) => {
      const delta = ((((desired - prev) % 360) + 540) % 360) - 180;
      return prev + delta;
    });
  };

  // Compute live reserved chair numbers from MongoDB reservations for the chosen zone & time
  const reservedSeatSet = useMemo(() => {
    const active = reservations.filter((r) => {
      const st = String(r.status || '').toLowerCase();
      if (st === 'cancelled' || st === 'completed') return false;
      const rz = String(r.zone || r.seatingZone || 'walnut-table').toLowerCase();
      return rz === reserveZone;
    });
    const bookedCovers = active.reduce((sum, r) => sum + Math.max(1, Number(r.guests || 2)), 0);
    // Distribute booked covers around the 12-chair ring (plus slot offset so switching times feels responsive)
    const slotOffset = reserveTime === '18:00' ? 0 : reserveTime === '19:30' ? 1 : 2;
    const count = Math.min(10, bookedCovers);
    const set = new Set();
    for (let i = 0; i < count; i += 1) {
      const seat = ((i * 2 + slotOffset) % 12) + 1;
      set.add(seat);
    }
    return set;
  }, [reservations, reserveZone, reserveTime]);

  // Always keep selected seats 100% synced with available (non-reserved) chairs
  const activeSelectedSeats = useMemo(() => {
    const openOnly = selectedSeats.filter((s) => !reservedSeatSet.has(s));
    if (openOnly.length > 0) return openOnly;
    const firstOpen = Array.from({ length: 12 }, (_, i) => i + 1).find((n) => !reservedSeatSet.has(n));
    return firstOpen ? [firstOpen] : [];
  }, [selectedSeats, reservedSeatSet]);

  const handleToggleSeat = (seatNum) => {
    if (reservedSeatSet.has(seatNum)) return;
    spinToSeat(seatNum);
    setSelectedSeats((prev) => {
      const clean = prev.filter((s) => !reservedSeatSet.has(s));
      if (clean.includes(seatNum)) {
        if (clean.length <= 1) return clean;
        return clean.filter((s) => s !== seatNum);
      }
      if (clean.length >= 6) return [...clean.slice(1), seatNum].sort((a, b) => a - b);
      return [...clean, seatNum].sort((a, b) => a - b);
    });
  };

  const handleChangeZoneOrTime = (nextZone, nextTime) => {
    setReserveZone(nextZone);
    setReserveTime(nextTime);
  };
  const location = useLocation();
  const pageRef = useRef(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      productService.getProducts(),
      categoryService.getCategories(),
      reservationService.getReservations().catch(() => []),
    ])
      .then(([d, c, r]) => {
        if (!alive) return;
        setDishes(d);
        setCategories(c);
        setReservations(Array.isArray(r) ? r : []);
      })
      .catch((err) => console.warn('Failed to load menu', err));
    return () => { alive = false; };
  }, []);

  const courses = useMemo(() => buildCourses(dishes), [dishes]);
  const featured = useMemo(() => {
    const flagged = dishes.filter((d) => d.featured && d.availability !== 'Sold Out');
    return (flagged.length >= 4 ? flagged : dishes).slice(0, 4);
  }, [dishes]);
  const chefRaw = useMemo(() => dishes.find((d) => d.chefSpecial) || dishes[0], [dishes]);
  const chef = useMemo(() => translateDish(chefRaw), [chefRaw, translateDish]);

  useReveal(pageRef, [dishes.length, categories.length]);

  // Hash navigation (/#tasting, /#story ...)
  useEffect(() => {
    if (!location.hash || dishes.length === 0) return undefined;
    const id = location.hash.slice(1);
    const t = setTimeout(() => {
      if (id === 'tasting') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(id);
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: 'smooth' });
    }, 350);
    return () => clearTimeout(t);
  }, [location.hash, dishes.length]);

  return (
    <div ref={pageRef}>
      {/* SECTION B - Interactive tasting table */}
      {courses.length >= 2 ? (
        <TastingTable courses={courses} />
      ) : (
        <section className="nh-tasting" aria-busy="true" />
      )}

      {/* LIVE KITCHEN STATUS & DELIVERY RIBBON */}
      <div className="nh-kitchen-bar">
        <div className="nh-container nh-kitchen-bar__inner">
          <div className="nh-kitchen-bar__item">
            <span className="nh-live-dot" aria-hidden="true" />
            <strong>{isKhmer ? 'ផ្ទះបាយកំពុងបើកដំណើរការ' : 'Kitchen Open'}</strong>
            <span className="nh-kitchen-bar__sep">·</span>
            <span>{isKhmer ? 'បម្រើអាហារ ១១:៣០ – ២២:៣០' : 'Service 11:30 – 22:30'}</span>
          </div>
          <div className="nh-kitchen-bar__item">
            <Clock size={14} color="#d4b57c" />
            <span>{isKhmer ? 'ដឹកជញ្ជូនភ្នំពេញ ២៥–៣៥ នាទី' : 'Phnom Penh Delivery · 25–35 min'}</span>
          </div>
          <div className="nh-kitchen-bar__item">
            <MapPin size={14} color="#d4b57c" />
            <span>{isKhmer ? '៤៨ វិថីព្រះស៊ីសុវត្ថិ' : '48 Sisowath Quay · Complimentary over $100'}</span>
          </div>
          <Link to="/shop" className="nh-kitchen-bar__cta">
            <Sparkles size={13} /> {isKhmer ? 'កុម្ម៉ង់ឥឡូវ' : 'Order Now'}
          </Link>
        </div>
      </div>

      {/* SECTION C - Featured dishes */}
      <section className="nh-section" id="featured">
        <div className="nh-container">
          <div className="nh-section-head">
            <div data-reveal>
              <span className="nh-label">{t('home.featuredLabel')}</span>
              <h2 className="nh-h2">{t('home.featuredTitle')} <em>{t('home.featuredEm')}</em></h2>
            </div>
            <Link to="/shop" className="nh-link-arrow" data-reveal>{t('home.viewMenu')} <ArrowRight size={14} /></Link>
          </div>
          {featured.length === 0 ? (
            <div className="nh-grid nh-grid--4">{[0, 1, 2, 3].map((i) => <div className="nh-skel" key={i} />)}</div>
          ) : (
            <div className="nh-grid nh-grid--4" data-reveal-stagger>
              {featured.map((d) => <ProductCard key={d.id} product={d} />)}
            </div>
          )}
        </div>
      </section>

      {/* SECTION D - Menu categories */}
      <section className="nh-section" id="categories" style={{ paddingTop: 0 }}>
        <div className="nh-container">
          <div className="nh-section-head">
            <div data-reveal>
              <span className="nh-label">{t('home.categoriesLabel')}</span>
              <h2 className="nh-h2">{t('home.categoriesTitle')} <em>{t('home.categoriesEm')}</em></h2>
            </div>
          </div>
          <div className="nh-cats" data-reveal-stagger>
            {categories.slice(0, 5).map((rawCat, idx) => {
              const c = translateCategory(rawCat);
              const dishCount = dishes.filter(
                (d) => String(d.category || '').toLowerCase() === String(rawCat.name || '').toLowerCase()
              ).length;
              return (
                <Link key={rawCat.id} to={`/shop?category=${encodeURIComponent(rawCat.name)}`} className="nh-cat">
                  <img src={rawCat.image} alt={c.name} loading="lazy" />
                  <span className="nh-cat__badge">
                    <span className="nh-cat__num">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="nh-cat__sep" aria-hidden="true">·</span>
                    <span>{dishCount || 2} {isKhmer ? 'មុខ' : 'dishes'}</span>
                  </span>
                  <div className="nh-cat__text">
                    <div>
                      <h3>{c.name}</h3>
                      <p>{c.description}</p>
                    </div>
                    <span className="nh-cat__arrow"><ArrowUpRight size={18} /></span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION E - Chef's special */}
      {chef && (
        <section className="nh-section nh-chef" id="chef">
          <div className="nh-container nh-chef__grid">
            <div className="nh-chef__media" data-reveal>
              <span className="nh-chef__ring nh-chef__ring--2" />
              <span className="nh-chef__ring" />
              <img src={chef.image} alt={chef.name} loading="lazy" />
            </div>
            <div style={{ display: 'grid', gap: 22 }}>
              <span className="nh-label" data-reveal>{t('home.chefLabel')}</span>
              <h2 className="nh-h2" data-reveal>{chef.name}</h2>
              <p className="nh-lead" data-reveal>{chef.description}</p>
              <blockquote className="nh-quote" data-reveal>
                {t('home.chefQuote')}
                <small>{t('home.chefRec')}</small>
              </blockquote>
              <div className="nh-tags" data-reveal>
                {(chef.ingredients || []).map((i) => <span className="nh-tag" key={i}>{i}</span>)}
              </div>
              <div style={{ display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }} data-reveal>
                <span className="nh-price" style={{ fontSize: 40 }}>${Number(chef.price).toFixed(2)}</span>
                <button type="button" className="nh-btn nh-btn--gold" onClick={() => addToCart(chef, 1)} disabled={chef.stock <= 0}>
                  <ShoppingBag size={14} /> {t('home.orderThisDish')}
                </button>
                <Link to={`/shop/${chef.id}`} className="nh-link-arrow">{t('home.viewDetails')}</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION F - Restaurant story (Michelin-star editorial spread) */}
      <section className="nh-section nh-story" id="story">
        <div className="nh-container nh-story__grid">
          <div className="nh-story__imgs" data-reveal>
            <div className="nh-story__frame-accent" aria-hidden="true" />
            <div className="nh-story__img nh-story__img--a">
              <img src="/img/menu/drink-01.jpg" alt="YEAK Phnom Penh candlelit dining atmosphere" data-parallax="5" loading="lazy" />
              <div className="nh-story__vignette" aria-hidden="true" />
              <span className="nh-story__tag">48 Sisowath Quay · Phnom Penh</span>
            </div>
            <div className="nh-story__img nh-story__img--b">
              <img src="/img/menu/khmer-04.jpg" alt="Kampot Pepper Beef — Signature Khmer Tasting Course" data-parallax="8" loading="lazy" />
              <div className="nh-story__vignette" aria-hidden="true" />
            </div>
            <div className="nh-story__badge">
              <img src="/img/yeak-logo.png" alt="YEAK" />
              <div>
                <strong>{isKhmer ? 'មេចុងភៅ សុភា វណ្ណ' : 'Chef Sophea Vann'}</strong>
                <span>{isKhmer ? 'ម្ហូបខ្មែរប្រណីតសម័យថ្មី' : 'Modern Khmer Fine Dining'}</span>
              </div>
            </div>
          </div>

          <div className="nh-story__copy">
            <span className="nh-label" data-reveal>{t('home.storyLabel')}</span>
            <h2 className="nh-h2" data-reveal>{t('home.storyTitle1')} <em>{t('home.storyTitleEm')}</em> {t('home.storyTitle2')}</h2>
            <div className="nh-story__divider" aria-hidden="true" />
            <p className="nh-lead" data-reveal>{t('home.storyP1')}</p>
            <p className="nh-lead" data-reveal>{t('home.storyP2')}</p>
            <div className="nh-pillars" data-reveal-stagger>
              <div className="nh-pillar">
                <span className="nh-pillar__num">01</span>
                <b>{t('home.pillar1Title')}</b>
                <span>{t('home.pillar1Desc')}</span>
              </div>
              <div className="nh-pillar">
                <span className="nh-pillar__num">02</span>
                <b>{t('home.pillar2Title')}</b>
                <span>{t('home.pillar2Desc')}</span>
              </div>
              <div className="nh-pillar">
                <span className="nh-pillar__num">03</span>
                <b>{t('home.pillar3Title')}</b>
                <span>{t('home.pillar3Desc')}</span>
              </div>
            </div>
            <div style={{ marginTop: 10 }} data-reveal>
              <Link to="/about" className="nh-link-arrow">
                {isKhmer ? 'អានរឿងរ៉ាវរបស់យើង' : 'Explore our philosophy'} <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION G - Interactive 12-Seat Candlelit Chef's Table Reservation */}
      <section className="nh-reserve" id="reservation">
        <div className="nh-reserve__ambient" aria-hidden="true" />
        <div className="nh-container">
          <div className="nh-reserve__grid">
            <div className="nh-reserve__inner">
              <span className="nh-label" data-reveal>{t('home.resLabel')}</span>
              <h2 className="nh-h2" data-reveal>{t('home.resTitle')} <em>{t('home.resTitleEm')}</em></h2>
              <p className="nh-lead" data-reveal>{t('home.resLead')}</p>

              {/* Sleek Unified Zone & Time Segmented Bar */}
              <div className="nh-res-controls" data-reveal>
                <div className="nh-res-seg" role="group" aria-label="Dining zone">
                  {RESERVE_ZONES.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => handleChangeZoneOrTime(z.id, reserveTime)}
                      className={`nh-res-seg__btn ${reserveZone === z.id ? 'is-on' : ''}`}
                    >
                      {isKhmer ? z.labelKh : z.label}
                    </button>
                  ))}
                </div>
                <div className="nh-res-seg nh-res-seg--time" role="group" aria-label="Seating time">
                  {RESERVE_TIMES.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => handleChangeZoneOrTime(reserveZone, slot)}
                      className={`nh-res-seg__btn ${reserveTime === slot ? 'is-on' : ''}`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="nh-reserve__facts" data-reveal>
                <div><b>{12 - reservedSeatSet.size}</b><span>{isKhmer ? 'កៅអីទំនេរ' : 'Seats Open'}</span></div>
                <div><b>{activeSelectedSeats.length}</b><span>{isKhmer ? 'ភ្ញៀវរើស' : 'Your Party'}</span></div>
                <div><b>${activeSelectedSeats.length * 148}</b><span>{isKhmer ? 'ឈុតអាហារ' : 'Tasting Est.'}</span></div>
              </div>

              <div className="nh-reserve__cta-row" data-reveal>
                <Link
                  to={`/reservation?zone=${encodeURIComponent(reserveZone)}&time=${encodeURIComponent(reserveTime)}&guests=${activeSelectedSeats.length}&seats=${activeSelectedSeats.join(',')}`}
                  className="nh-btn nh-btn--gold"
                >
                  {isKhmer
                    ? `កក់ ${activeSelectedSeats.length} កៅអី`
                    : `Reserve ${activeSelectedSeats.length} ${activeSelectedSeats.length === 1 ? 'Seat' : 'Seats'}`} <ArrowRight size={14} />
                </Link>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`${reserveZone}-${reserveTime}-${activeSelectedSeats.join(',')}`}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="nh-reserve__live-pill"
                  >
                    <span className="nh-reserve__live-dot" />
                    {isKhmer
                      ? `កៅអី ${activeSelectedSeats.map((s) => String(s).padStart(2, '0')).join(', ')} · ${reserveTime}`
                      : `Chairs ${activeSelectedSeats.map((s) => String(s).padStart(2, '0')).join(', ')} · ${reserveTime}`}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            {/* Sculpted Interactive 12-Chair Walnut Dining Table (connected to live MongoDB reservations) */}
            <div className="nh-rtable-wrap" data-reveal>
              <div className="nh-rstage">
                <div className="nh-rtable__orbit" aria-hidden="true" />

                {/* Rotating Carousel Layer: 12 Chairs + Walnut Wood + 12 Charger Plates all spin together! */}
                <motion.div
                  className="nh-rstage__wheel"
                  animate={{ rotate: tableRotation }}
                  transition={{ duration: 0.88, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* 12 Sculpted Chairs arranged AROUND the outside of the table */}
                  {Array.from({ length: 12 }, (_, idx) => {
                    const seatNum = idx + 1;
                    const angleDeg = idx * 30 - 90; // 01 at 12 o'clock
                    const rad = (angleDeg * Math.PI) / 180;
                    const radiusPct = 44.5;
                    const left = `${50 + radiusPct * Math.cos(rad)}%`;
                    const top = `${50 + radiusPct * Math.sin(rad)}%`;
                    const chairFaceDeg = idx * 30;
                    const isReserved = reservedSeatSet.has(seatNum);
                    const isSelected = activeSelectedSeats.includes(seatNum);
                    const isFocused = focusSeat === seatNum && isSelected;
                    return (
                      <motion.button
                        key={seatNum}
                        type="button"
                        disabled={isReserved}
                        onClick={() => handleToggleSeat(seatNum)}
                        style={{ left, top }}
                        whileHover={!isReserved ? { scale: 1.12 } : undefined}
                        whileTap={!isReserved ? { scale: 0.94 } : undefined}
                        animate={{ scale: isSelected ? 1.15 : 1 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className={`nh-rchair ${isReserved ? 'is-reserved' : 'is-open'} ${isSelected ? 'is-selected' : ''}`}
                        title={
                          isReserved
                            ? `Chair ${String(seatNum).padStart(2, '0')} · Booked`
                            : isSelected
                              ? `Deselect Chair ${String(seatNum).padStart(2, '0')}`
                              : `Add Chair ${String(seatNum).padStart(2, '0')} to your party`
                        }
                        aria-label={`Chair ${seatNum} ${isReserved ? 'reserved' : isSelected ? 'selected' : 'available'}`}
                      >
                        {isFocused && (
                          <motion.span
                            key={`ripple-${seatNum}-${activeSelectedSeats.length}`}
                            className="nh-rseat__ripple"
                            initial={{ scale: 0.78, opacity: 0.85 }}
                            animate={{ scale: 1.85, opacity: 0 }}
                            transition={{ duration: 0.85, ease: 'easeOut' }}
                          />
                        )}
                        <span
                          className="nh-rchair__shell"
                          style={{ transform: `rotate(${chairFaceDeg}deg)` }}
                        >
                          <span className="nh-rchair__back" />
                          <span className="nh-rchair__cushion" />
                        </span>
                        {/* Counter-rotate number so 01-12 stay upright while spinning */}
                        <motion.span
                          className="nh-rchair__num"
                          animate={{ rotate: -tableRotation }}
                          transition={{ duration: 0.88, ease: [0.22, 1, 0.36, 1] }}
                        >
                          {String(seatNum).padStart(2, '0')}
                        </motion.span>
                      </motion.button>
                    );
                  })}

                  {/* Inner Circular Walnut Wood + 12 Charger Plates (spins smoothly with chairs) */}
                  <div className="nh-rtable">
                    <img
                      src="/img/menu/table-photo.jpg"
                      alt=""
                      className="nh-rtable__wood"
                    />
                    <div className="nh-rtable__vignette" aria-hidden="true" />
                    <div className="nh-rtable__brass-ring" aria-hidden="true" />

                    {Array.from({ length: 12 }, (_, idx) => {
                      const seatNum = idx + 1;
                      const rad = ((idx * 30 - 90) * Math.PI) / 180;
                      const r = 38.5;
                      const isReserved = reservedSeatSet.has(seatNum);
                      const isSelected = activeSelectedSeats.includes(seatNum);
                      return (
                        <span
                          key={`plate-${seatNum}`}
                          aria-hidden="true"
                          style={{ left: `${50 + r * Math.cos(rad)}%`, top: `${50 + r * Math.sin(rad)}%` }}
                          className={`nh-rplate ${isSelected ? 'is-selected' : ''} ${isReserved ? 'is-reserved' : ''}`}
                        />
                      );
                    })}
                  </div>
                </motion.div>

                {/* Soft Feathered Candlelight Aura at 9 o'clock welcoming the spun chair */}
                <div className="nh-rtable__spotlight" aria-hidden="true" />

                {/* Fixed Upright Centerpiece Obsidian Well with YEAK Crest */}
                <div className="nh-rtable__center nh-rtable__center--fixed">
                  <span className="nh-rtable__candle" aria-hidden="true" />
                  <img src="/img/yeak-logo.png" alt="YEAK" className="nh-rtable__crest" />
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${reserveZone}-${focusSeat}-${activeSelectedSeats.length}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.22 }}
                      style={{ position: 'relative', zIndex: 2 }}
                    >
                      <span className="nh-rtable__center-tag" style={{ display: 'block' }}>
                        {isKhmer
                          ? `${activeSelectedSeats.length} កៅអី · ${reserveTime}`
                          : `${activeSelectedSeats.length} ${activeSelectedSeats.length === 1 ? 'SEAT' : 'SEATS'} · ${reserveTime}`}
                      </span>
                      <span className="nh-rtable__center-sub" style={{ display: 'block' }}>
                        {isKhmer
                          ? (RESERVE_ZONES.find((z) => z.id === reserveZone)?.labelKh || 'តុឈើវ៉ាល់ណាត់')
                          : (RESERVE_ZONES.find((z) => z.id === reserveZone)?.label || 'WALNUT TABLE').toUpperCase()}
                      </span>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* Legend Bar */}
              <div className="nh-rtable__legend">
                <span><i className="nh-rleg nh-rleg--open" /> {isKhmer ? 'កៅអីទំនេរ (ចុចរើសច្រើន)' : 'Available (click to add)'}</span>
                <span><i className="nh-rleg nh-rleg--selected" /> {isKhmer ? 'កៅអីអ្នករើស' : 'Your Party'}</span>
                <span><i className="nh-rleg nh-rleg--reserved" /> {isKhmer ? 'បានកក់ផ្ទាល់' : 'Live Booked'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION G - Editorial Guest Impressions & Press */}
      <section className="nh-section nh-reviews-band">
        <div className="nh-container">
          <div className="nh-section-head">
            <div>
              <span className="nh-label">{isKhmer ? 'មតិភ្ញៀវ និងការវាយតម្លៃ' : 'Guest Impressions'}</span>
              <h2 className="nh-h2">
                {isKhmer ? 'សំឡេងពី' : 'Words from'} <em>{isKhmer ? 'តុអាហារ' : 'the table'}</em>
              </h2>
            </div>
            <div className="nh-reviews-band__score">
              <div className="nh-reviews-band__stars" aria-label="4.9 out of 5 stars">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} size={14} fill="#d4b57c" color="#d4b57c" />
                ))}
              </div>
              <span>4.9 · 340+ {isKhmer ? 'ការវាយតម្លៃ' : 'verified diners'}</span>
            </div>
          </div>

          <div className="nh-reviews-grid">
            <article className="nh-review-card">
              <div className="nh-review-card__stars">
                {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={12} fill="#d4b57c" color="#d4b57c" />)}
              </div>
              <blockquote>
                &ldquo;The Kampot Pepper Crab and Amok Trey arrived warm in stoneware-grade packaging — genuinely the finest Khmer dining experience in Phnom Penh, whether at the walnut table or at home.&rdquo;
              </blockquote>
              <footer>
                <strong>Sovannara K.</strong>
                <span>Sisowath Quay · Verified Order</span>
              </footer>
            </article>

            <article className="nh-review-card">
              <div className="nh-review-card__stars">
                {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={12} fill="#d4b57c" color="#d4b57c" />)}
              </div>
              <blockquote>
                &ldquo;Quiet confidence in every course. Hand-pounded kroeung, wild Mekong fish, and a palm-sugar cocktail list that rivals Asia&apos;s best tasting rooms.&rdquo;
              </blockquote>
              <footer>
                <strong>Phnom Penh Culinary Review</strong>
                <span>2026 Dining Guide · Editor&apos;s Pick</span>
              </footer>
            </article>

            <article className="nh-review-card">
              <div className="nh-review-card__stars">
                {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={12} fill="#d4b57c" color="#d4b57c" />)}
              </div>
              <blockquote>
                &ldquo;Booked four seats at the Angkor Salon and ordered the Num Banh Chok again the next afternoon. Fast delivery, effortless KHQR payment, unforgettable flavours.&rdquo;
              </blockquote>
              <footer>
                <strong>Claire &amp; Dara M.</strong>
                <span>BKK1 · Repeat Guest</span>
              </footer>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
