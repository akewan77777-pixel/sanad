'use client';

/**
 * Cinematic deep-ocean backdrop: layered liquid shapes, soft lights and depth.
 * Pure CSS transforms so it stays cheap on phones; motion switches off for
 * prefers-reduced-motion.
 */
export function LiquidBackground() {
  return (
    <div className="lg-bg" aria-hidden="true">
      <span className="lg-light lg-light--top" />
      <span className="lg-light lg-light--mid" />
      <span className="lg-blob lg-blob--a" />
      <span className="lg-blob lg-blob--b" />
      <span className="lg-blob lg-blob--c" />
      <span className="lg-blob lg-blob--d" />
      <span className="lg-veil" />
    </div>
  );
}
