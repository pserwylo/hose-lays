// Maps the flow through a hose to the duration of one dash cycle of the moving
// flow overlay (.hose-flow). Dash speed is proportional to flow, so the cycle
// time falls off with flow: a conserving 250 L/min is visibly slower than the
// 360 L/min first water and the ~700 L/min of a second crew. No flow returns
// null so the overlay is not drawn at all.
const REFERENCE_LPM = 1000;
const REFERENCE_DURATION_S = 0.6;
const MIN_DURATION_S = 0.3;
const MAX_DURATION_S = 4;

export const hoseFlowDuration = (flowLpm: number): number | null => {
  if (flowLpm <= 0) return null;
  const duration = (REFERENCE_DURATION_S * REFERENCE_LPM) / flowLpm;
  return Math.min(MAX_DURATION_S, Math.max(MIN_DURATION_S, duration));
};
