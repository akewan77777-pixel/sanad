/**
 * The Christmas season is a date range, decided on the server: from the first of
 * December until Coptic Christmas ends, January 7 at midnight in Cairo.
 */
export const CHRISTMAS_START = '2026-12-01T00:00:00+02:00';
export const CHRISTMAS_END = '2027-01-07T00:00:00+02:00';

export function christmasSeason(now: Date = new Date()): { active: boolean; endsAt: string; startsAt: string } {
  const t = now.getTime();
  return {
    active: t >= Date.parse(CHRISTMAS_START) && t < Date.parse(CHRISTMAS_END),
    startsAt: CHRISTMAS_START,
    endsAt: CHRISTMAS_END,
  };
}
