import { DURATION, EASE_SOFT } from './motionEngine';

/** Staggered scroll reveal for section content. */
export const scrollReveal = (index = 0) => ({
  initial: { y: 18 },
  whileInView: { y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: DURATION.reveal, delay: index * 0.05, ease: EASE_SOFT },
});
