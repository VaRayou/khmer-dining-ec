import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Shared motion tokens so every animation uses the same timing + easing. */
export const MOTION = {
  fast: 0.4,
  base: 0.8,
  slow: 1.2,
  ease: 'power3.out',
  easeInOut: 'power3.inOut',
  easeSoft: 'power2.out',
};

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export { gsap, ScrollTrigger };
