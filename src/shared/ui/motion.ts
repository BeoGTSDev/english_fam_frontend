/** Only when the device clearly allows motion. */
export const motionAllowed = () =>
  globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)').matches ===
  true
