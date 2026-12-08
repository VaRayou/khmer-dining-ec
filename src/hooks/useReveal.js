import { useLayoutEffect } from 'react';
import { gsap, ScrollTrigger, MOTION, prefersReducedMotion } from '../lib/gsap';

/**
 * Scroll-based reveal system.
 *   [data-reveal]          fade + rise once when scrolled into view
 *   [data-reveal-stagger]  children rise in sequence
 *   [data-split]           text line mask reveal (child span slides up)
 *   [data-parallax="n"]    subtle vertical parallax (n = % travel, default 8)
 * Respects prefers-reduced-motion (content simply stays visible).
 */
export function useReveal(scopeRef, deps = []) {
  useLayoutEffect(() => {
    const scope = scopeRef.current;
    if (!scope || prefersReducedMotion()) return undefined;

    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
    const travel = isMobile ? 18 : 44;
    const dur = isMobile ? 0.45 : MOTION.slow;

    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: travel,
          opacity: 0,
          duration: dur,
          ease: MOTION.ease,
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        });
      });

      gsap.utils.toArray('[data-reveal-stagger]').forEach((group) => {
        gsap.from(group.children, {
          y: isMobile ? 20 : 56,
          opacity: 0,
          duration: dur,
          ease: MOTION.ease,
          stagger: isMobile ? 0.05 : 0.12,
          scrollTrigger: { trigger: group, start: 'top 90%', once: true },
        });
      });

      gsap.utils.toArray('[data-split]').forEach((el) => {
        const inner = el.querySelectorAll(':scope > span');
        if (!inner.length) return;
        gsap.from(inner, {
          yPercent: isMobile ? 60 : 110,
          duration: dur,
          ease: MOTION.ease,
          stagger: isMobile ? 0.06 : 0.12,
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        });
      });

      if (!isMobile) {
        gsap.utils.toArray('[data-parallax]').forEach((el) => {
          const amount = Number(el.getAttribute('data-parallax')) || 8;
          gsap.fromTo(
            el,
            { yPercent: -amount },
            {
              yPercent: amount,
              ease: 'none',
              scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
            }
          );
        });
      }
    }, scope);

    ScrollTrigger.refresh();
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export default useReveal;
