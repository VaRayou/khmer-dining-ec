import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Mouse, ShoppingBag, Wine } from 'lucide-react';
import { gsap, MOTION, prefersReducedMotion } from '../../lib/gsap';
import { TASTING_MENU_PRICE, WINE_PAIRING_PRICE } from '../../data/demoMenu';
import KbachTitle from './KbachTitle';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';

const TABLE_IMG = '/img/menu/table-photo.jpg';
const SCROLL_PER_COURSE = 0.52;
const FLAT_PLATE_IMAGES = [
  '/img/menu/khmer-03.jpg',
  '/img/menu/khmer-05.jpg',
  '/img/menu/khmer-07.jpg',
  '/img/menu/khmer-08.jpg',
];

/**
 * Interactive tasting-menu circular dining table.
 *
 * Single-source-of-truth physics engine (zero competing tweens):
 * - `s.pos` is the live visual course position (0 .. count-1).
 * - Scrolling updates `s.targetPos` and a single RAF ticker smoothly eases `s.pos -> s.targetPos`.
 * - Clicking a dish locks `s.mode = 'spin'` and runs ONE dedicated GSAP tween on `s.pos`
 *   with smooth `power3.inOut` acceleration/deceleration so the wooden table physically spins
 *   straight to that dish with zero jitter or ScrollTrigger fight.
 */
function TastingTable({ courses }) {
  const count = courses.length;
  const step = 360 / count;

  const { addToCart } = useCart();
  const { t, isKhmer, translateDish } = useLanguage();
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const wrapRef = useRef(null);
  const introRef = useRef(null);
  const rotRef = useRef(null);
  const plateRefs = useRef([]);
  const panelRef = useRef(null);

  const state = useRef({
    pos: 0,
    targetPos: 0,
    intro: 0,
    active: 0,
    d: 960,
    mobile: false,
    mode: 'idle', // 'idle' | 'scroll' | 'drag' | 'spin'
    moved: 0,
    vel: 0,
    ignoreScrollUntil: 0,
  });
  const stRef = useRef(null);
  const spinTweenRef = useRef(null);
  const [active, setActive] = useState(0);
  const [pulseIdx, setPulseIdx] = useState(-1);
  const [withPairing, setWithPairing] = useState(false);
  const prevActive = useRef(0);
  const firstCourse = useRef(true);

  const render = useCallback(() => {
    const s = state.current;
    const n = count;
    const A = s.mobile ? 270 : 180;
    const R = s.d * 0.36;
    const pos = s.pos - (1 - s.intro) * 1.15;

    if (rotRef.current) {
      rotRef.current.style.transform = `translate3d(0, 0, 0) rotate(${(-pos * step).toFixed(3)}deg)`;
    }

    plateRefs.current.forEach((el, i) => {
      if (!el) return;
      const delta = ((((i - pos + n / 2) % n) + n) % n) - n / 2;
      const theta = ((A + delta * step) * Math.PI) / 180;
      const x = Math.cos(theta) * R;
      const y = Math.sin(theta) * R;
      const t = Math.min(1, Math.abs(delta));
      const prox = 0.5 * (1 + Math.cos(t * Math.PI));
      const scale = 0.84 + 0.28 * prox;
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${(delta * step).toFixed(3)}deg) scale(${scale.toFixed(4)})`;
      el.style.zIndex = prox > 0.55 ? 5 : 2;
    });

    if (s.mode !== 'spin') {
      const idx = Math.min(n - 1, Math.max(0, Math.round(s.pos)));
      if (idx !== s.active) {
        s.active = idx;
        setActive(idx);
      }
    }
  }, [count, step]);

  const scrollForCourse = useCallback((i) => {
    const st = stRef.current;
    if (!st) return window.scrollY;
    return st.start + (i / (count - 1)) * (st.end - st.start);
  }, [count]);

  /** Physically spin the circular table directly to course index `i` with zero glitch. */
  const goTo = useCallback((i) => {
    const target = Math.min(count - 1, Math.max(0, i));
    const s = state.current;

    if (spinTweenRef.current) {
      spinTweenRef.current.kill();
      spinTweenRef.current = null;
    }

    s.vel = 0;
    s.mode = 'spin';
    s.targetPos = target;
    setPulseIdx(target);

    if (s.active !== target) {
      s.active = target;
      setActive(target);
    }

    // Take the natural shortest circular arc around the round table
    const shortestDelta = ((((target - s.pos + count / 2) % count) + count) % count) - count / 2;
    const spinEnd = s.pos + shortestDelta;
    const absDelta = Math.abs(shortestDelta);
    // Deliberate, weighted lazy-Susan spin (1.05s - 1.9s) so the table visibly glides to the chosen dish
    const dur = Math.min(1.9, Math.max(1.05, 0.8 + absDelta * 0.32));

    spinTweenRef.current = gsap.to(s, {
      pos: spinEnd,
      duration: dur,
      ease: 'power2.inOut',
      onUpdate: render,
      onComplete: () => {
        s.pos = target;
        s.targetPos = target;
        render();
        // Sync page scroll cleanly once the spin lands, ignoring the synthetic scroll event
        s.ignoreScrollUntil = performance.now() + 200;
        const targetY = scrollForCourse(target);
        if (Math.abs(window.scrollY - targetY) > 2) {
          window.scrollTo({ top: targetY, behavior: 'instant' });
        }
        s.mode = 'idle';
        spinTweenRef.current = null;
      },
    });
  }, [count, render, scrollForCourse]);

  /* ---- Pin ScrollTrigger + single 60fps smoothing ticker ---- */
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const s = state.current;
    const reduce = prefersReducedMotion();

    const measure = () => {
      if (!wrapRef.current) return;
      s.d = wrapRef.current.offsetWidth || 960;
      s.mobile = window.matchMedia('(max-width: 860px)').matches;
      render();
    };

    const tick = (_time, deltaTime) => {
      const dt = Math.min(deltaTime, 50) / 16.667;

      // Drag momentum coasting -> settles smoothly onto nearest course
      if (s.mode === 'idle' && Math.abs(s.vel) > 0.0004) {
        s.pos = gsap.utils.clamp(0, count - 1, s.pos + s.vel * dt);
        s.targetPos = s.pos;
        s.vel *= Math.pow(0.92, dt);
        render();
        if (Math.abs(s.vel) <= 0.002) {
          s.vel = 0;
          goTo(Math.round(s.pos));
        }
        return;
      }

      // Smooth follow during wheel/trackpad scrolling
      if (s.mode === 'scroll') {
        const diff = s.targetPos - s.pos;
        if (Math.abs(diff) > 0.0005) {
          const factor = 1 - Math.pow(0.86, dt);
          s.pos += diff * factor;
          render();
        } else {
          s.pos = s.targetPos;
          render();
          s.mode = 'idle';
        }
      }
    };

    const ctx = gsap.context(() => {
      measure();

      stRef.current = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * SCROLL_PER_COURSE * count)}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (s.mode === 'spin' || s.mode === 'drag' || performance.now() < s.ignoreScrollUntil) return;
            s.targetPos = self.progress * (count - 1);
            s.mode = 'scroll';
          },
        },
      }).scrollTrigger;

      gsap.ticker.add(tick);

      if (reduce) {
        s.intro = 1;
        render();
      } else {
        const tl = gsap.timeline({ defaults: { ease: MOTION.ease } });
        tl.fromTo(introRef.current, { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.25 }, 0)
          .to(s, { intro: 1, duration: 1.5, ease: 'power3.out', onUpdate: render }, 0)
          .from('.nh-tasting [data-intro]', { y: 24, opacity: 0, duration: MOTION.base, stagger: 0.07 }, 0.25);
      }
    }, section);

    const ro = new ResizeObserver(measure);
    if (wrapRef.current) ro.observe(wrapRef.current);
    window.addEventListener('resize', measure);

    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      window.removeEventListener('resize', measure);
      if (spinTweenRef.current) spinTweenRef.current.kill();
      ctx.revert();
      stRef.current = null;
    };
  }, [count, goTo, render]);

  /* ---- Left panel silky course cross-fade ---- */
  useEffect(() => {
    if (firstCourse.current) {
      firstCourse.current = false;
      return undefined;
    }
    const dir = active >= prevActive.current ? 1 : -1;
    prevActive.current = active;
    const reduce = prefersReducedMotion();
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.nh-swap',
        { y: reduce ? 0 : 14 * dir, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, ease: 'expo.out', stagger: 0.045, force3D: true, overwrite: true }
      );
    }, panelRef);
    return () => ctx.revert();
  }, [active]);

  /* ---- Direct physical pointer drag (rotates `s.pos` directly with inertia) ---- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const s = state.current;
    let last = null;

    const angleAt = (e) => {
      const r = wrapRef.current.getBoundingClientRect();
      return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    };

    const onDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      s.moved = 0;
      s.vel = 0;
      last = { a: angleAt(e), x: e.clientX, y: e.clientY, t: performance.now(), captured: false };
    };

    const onMove = (e) => {
      if (!last) return;
      const dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
      if (!last.captured && dist < 5) return;
      if (!last.captured) {
        last.captured = true;
        if (spinTweenRef.current) {
          spinTweenRef.current.kill();
          spinTweenRef.current = null;
        }
        s.mode = 'drag';
        stage.setPointerCapture?.(e.pointerId);
        stage.classList.add('is-dragging');
        last.a = angleAt(e);
        last.t = performance.now();
        return;
      }

      const a = angleAt(e);
      let dA = a - last.a;
      if (dA > 180) dA -= 360;
      if (dA < -180) dA += 360;
      const dPos = -dA / step;
      const now = performance.now();
      const dt = Math.max(4, now - last.t);

      s.moved += Math.abs(dA);
      s.pos = gsap.utils.clamp(0, count - 1, s.pos + dPos);
      s.targetPos = s.pos;
      s.vel = s.vel * 0.55 + ((dPos / dt) * 16.667) * 0.45;
      render();

      last.a = a;
      last.t = now;
    };

    const onUp = (e) => {
      if (!last) return;
      const wasCaptured = last.captured;
      last = null;
      stage.classList.remove('is-dragging');
      if (wasCaptured) {
        stage.releasePointerCapture?.(e.pointerId);
        s.mode = 'idle';
        if (Math.abs(s.vel) < 0.008) {
          s.vel = 0;
          goTo(Math.round(s.pos));
        }
      }
    };

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    return () => {
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointercancel', onUp);
    };
  }, [count, step, goTo, render]);

  const onKeyDown = (e) => {
    if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); goTo(active + 1); }
    if (['ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); goTo(active - 1); }
  };

  const course = courses[active] || courses[0];
  const displayCourse = translateDish(course);
  const ingredients = (displayCourse?.ingredients || []).slice(0, 4);

  const renderTitle = (title) => {
    const commaIdx = title.indexOf(',');
    if (commaIdx > -1) {
      return (
        <>
          {title.slice(0, commaIdx + 1)}{' '}
          <em>{title.slice(commaIdx + 1).trim()}</em>
        </>
      );
    }
    const words = title.split(' ');
    if (words.length >= 3) {
      return (
        <>
          {words[0]} <em>{words[1]}</em> {words.slice(2).join(' ')}
        </>
      );
    }
    return title;
  };

  return (
    <section
      ref={sectionRef}
      id="tasting"
      className="nh-tasting"
      aria-roledescription="carousel"
      aria-label="Eight-course tasting menu"
    >
      <div className="nh-tasting__grid">
        {/* ---------- LEFT: editorial panel ---------- */}
        <div className="nh-panel" ref={panelRef}>
          <div className="nh-course-row" data-intro>
            <span className="nh-course-count" aria-live="polite">
              {t('hero.courseOf')} {active + 1} {t('hero.of')} {count}
            </span>
            <div
              className="nh-dashes"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={count}
              aria-valuenow={active + 1}
            >
              {courses.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  className={`nh-dash ${i <= active ? 'is-done' : ''} ${i === active ? 'is-active' : ''}`}
                  onClick={() => goTo(i)}
                  aria-label={`Go to course ${i + 1}: ${c.name}`}
                />
              ))}
            </div>
          </div>

          {course.nameKh && (
            <KbachTitle text={course.nameKh} className="nh-swap" />
          )}
          {(!isKhmer || !course.nameKh) && (
            <h1 className="nh-dish-title nh-swap">
              {isKhmer ? displayCourse.name : renderTitle(course.name)}
            </h1>
          )}
          <p className="nh-dish-desc nh-swap">{displayCourse.description}</p>

          <div className="nh-tags nh-swap" aria-label="Ingredients">
            {ingredients.map((ing) => (
              <span className="nh-tag-pill" key={ing}>{ing}</span>
            ))}
          </div>

          {course.winePairing && (
            <div className="nh-pairing-card nh-swap">
              <span className="nh-pairing-card__label">{t('hero.pairing')}</span>
              <strong className="nh-pairing-card__wine">{course.winePairing}</strong>
              <span className="nh-pairing-card__sub">
                {t('hero.pairingSub')} · ${TASTING_MENU_PRICE} {t('hero.perGuest')} ({t('hero.wine')} +${WINE_PAIRING_PRICE})
              </span>
            </div>
          )}

          <div className="nh-panel__actions" data-intro>
            <button
              type="button"
              className={`nh-cta-dark ${withPairing ? 'is-on' : ''}`}
              onClick={() => setWithPairing((v) => !v)}
              aria-pressed={withPairing}
            >
              <span className="nh-glow-dot" aria-hidden="true" />
              <Wine size={14} /> {t('hero.winePairing')} {withPairing ? `+$${WINE_PAIRING_PRICE}` : ''}
            </button>
            <button
              type="button"
              className="nh-cta-dark"
              onClick={() => addToCart(course, 1)}
              disabled={course.stock <= 0}
            >
              <ShoppingBag size={14} /> {t('hero.orderDish')} · ${Number(course.price).toFixed(0)}
            </button>
            <Link to="/reservation" state={{ experience: withPairing ? 'pairing' : 'tasting' }} className="nh-cta-outline">
              {t('hero.bookTasting')}
            </Link>
            <span className="nh-price-inline">
              ${withPairing ? TASTING_MENU_PRICE + WINE_PAIRING_PRICE : TASTING_MENU_PRICE} {t('hero.perGuest')}
            </span>
          </div>

          <div className="nh-panel__bottom" data-intro>
            <span className="nh-hint-pill">
              <Mouse size={14} /> {t('hero.hint')}
            </span>
            <div className="nh-panel__nav">
              <button type="button" className="nh-round-btn" onClick={() => goTo(active - 1)} aria-label="Previous course" disabled={active === 0}>
                <ArrowLeft size={15} />
              </button>
              <button type="button" className="nh-round-btn" onClick={() => goTo(active + 1)} aria-label="Next course" disabled={active === count - 1}>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* ---------- RIGHT: realistic dark walnut circular dining table ---------- */}
        <div
          className="nh-stage"
          ref={stageRef}
          tabIndex={0}
          onKeyDown={onKeyDown}
          role="group"
          aria-label="Circular dining table. Click any dish, drag, scroll or use arrow keys to spin."
        >
          <div className="nh-table-wrap" ref={wrapRef}>
            <div className="nh-table-intro" ref={introRef} style={{ position: 'absolute', inset: 0 }}>
              <div className="nh-table-rot" ref={rotRef}>
                <div className="nh-table-disc">
                  <img src={TABLE_IMG} alt="" draggable="false" />
                </div>
                <div className="nh-table-well" aria-hidden="true">
                  <img
                    src="/img/yeak-logo.png"
                    alt=""
                    className="nh-table-crest"
                    draggable="false"
                  />
                </div>
              </div>
              <div className="nh-table-vignette" />

              {courses.map((c, i) => {
                const needsRim = FLAT_PLATE_IMAGES.includes(c.image);
                return (
                  <button
                    key={c.id}
                    type="button"
                    ref={(el) => { plateRefs.current[i] = el; }}
                    className={`nh-plate ${needsRim ? 'nh-plate--framed' : ''} ${i === active ? 'is-active' : ''}`}
                    onClick={() => {
                      if (state.current.moved >= 3) return;
                      if (i === active) navigate(`/shop/${c.id}`);
                      else goTo(i);
                    }}
                    title={i === active ? `View ${c.name} details` : `Spin to ${c.name}`}
                    aria-label={i === active ? `View ${c.name} details` : `Spin to course ${i + 1}: ${c.name}`}
                  >
                    {i === pulseIdx && <span key={`p-${i}-${active}`} className="nh-plate__pulse" aria-hidden="true" />}
                    <span className="nh-plate__tip" aria-hidden="true">
                      <strong>{isKhmer ? (c.nameKh || c.name.split(',')[0]) : c.name.split(',')[0]}</strong>
                      <span>${Number(c.price).toFixed(0)}</span>
                    </span>
                    <span className="nh-plate__photo">
                      {needsRim ? (
                        <span className="nh-plate__inner-dish">
                          <img src={c.image} alt="" draggable="false" loading="eager" />
                        </span>
                      ) : (
                        <img src={c.image} alt="" draggable="false" loading="eager" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TastingTable;
