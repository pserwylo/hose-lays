// Physical scale and defaults shared by the graph layout and the add operations.
export const PIXELS_PER_METER = 4; // 30m hose = 120px
export const HOSE_LENGTH_METERS = 30;
// Horizontal gap between parallel runs leaving an appliance's outlets.
export const OUTLET_SPACING = 40;

// Supply pressures and appliance defaults (kPa, litres per minute).
export const HYDRANT_STATIC_PRESSURE_KPA = 800;
// Selectable hydrant supply strengths; a weak main may need a twin lay.
export const HYDRANT_SUPPLIES = [
  {label: "Bad", pressureKPa: 250},
  {label: "Medium", pressureKPa: 500},
  {label: "Strong", pressureKPa: HYDRANT_STATIC_PRESSURE_KPA},
];
export const PUMP_MAX_PRESSURE_KPA = 1400;
export const PUMP_DEFAULT_PRESSURE_KPA = 700;
// A running pump's discharge sags as it moves more water: the throttle setting
// is the shutoff pressure (no flow), and at this rated flow the discharge is
// PUMP_RATED_PRESSURE_RATIO of it. Linear between; see `pumpDischargeKPa`.
export const PUMP_RATED_FLOW_LPM = 1000;
export const PUMP_RATED_PRESSURE_RATIO = 0.7;
// Auto mode moves the throttle toward its target at this rate (kPa per second),
// which is what produces the brief sag or spike before the pump has caught up.
// Manual is instant; the operator is the loop.
export const PUMP_AUTO_RATE_KPA_PER_SECOND = 250;
// Time constant of the pump's pressure sensing: the loop reacts to a discharge
// low-passed over this window, so it takes a moment to notice a change at all.
export const PUMP_AUTO_LAG_SECONDS = 0.4;
export const BRANCH_DEFAULT_FLOW_LPM = 230;
export const BRANCH_MAX_FLOW_LPM = 500;
// The rules of thumb a firefighter works in their head: a loss per 30m for a
// band of flows. Shown as-is in the rule-of-thumb panel so the mental
// arithmetic can be checked against the solver. 25mm borrows the 38mm bands
// (AGENTS.md treats them the same).
export type FrictionBracket = {upToLpm: number; lossPer30mKPa: number};
export const FRICTION_BRACKETS: Record<"narrow" | "wide", FrictionBracket[]> = {
  narrow: [
    {upToLpm: 250, lossPer30mKPa: 100},
    {upToLpm: 500, lossPer30mKPa: 250},
  ],
  wide: [
    {upToLpm: 500, lossPer30mKPa: 50},
    {upToLpm: 1000, lossPer30mKPa: 100},
  ],
};
// The smooth curve is anchored on the bracket ceilings, so the rule-of-thumb
// panel and the solver never drift apart. See `frictionLossPer30m`.
export type FrictionAnchor = {flowLpm: number; lossKPa: number};
export const FRICTION_ANCHORS: Record<"narrow" | "wide", FrictionAnchor[]> = {
  narrow: FRICTION_BRACKETS.narrow.map((bracket) => ({flowLpm: bracket.upToLpm, lossKPa: bracket.lossPer30mKPa})),
  wide: FRICTION_BRACKETS.wide.map((bracket) => ({flowLpm: bracket.upToLpm, lossKPa: bracket.lossPer30mKPa})),
};
// The pressure a branch's spray pattern is designed for. Its dial setting is the
// flow it is rated to pass at this pressure; below it, less water and a poorer
// pattern. See `branchFlowLpm`.
export const BRANCH_RATED_PRESSURE_KPA = 700;
// Branch dial settings (L/min rated at BRANCH_RATED_PRESSURE_KPA); "flush" is
// the fully open nozzle, just the position above 475.
export const BRANCH_FLOWS = [
  {label: "115", flowLpm: 115},
  {label: "230", flowLpm: 230},
  {label: "360", flowLpm: 360},
  {label: "475", flowLpm: 475},
  {label: "Flush", flowLpm: BRANCH_MAX_FLOW_LPM},
];

// A branch is an orifice sized by its dial: the rated flow at the rated
// pressure fixes its conductance, and the flow then follows the square root of
// whatever pressure actually arrives (Q = k*sqrt(P)).
export const branchConductance = (ratedFlowLpm: number): number =>
  ratedFlowLpm / Math.sqrt(BRANCH_RATED_PRESSURE_KPA);

export const branchFlowLpm = (ratedFlowLpm: number, pressureKPa: number): number =>
  pressureKPa <= 0 ? 0 : branchConductance(ratedFlowLpm) * Math.sqrt(pressureKPa);

// A pump's discharge for a given total flow. `shutoffKPa` is the throttle
// setting; discharge falls in a straight line to PUMP_RATED_PRESSURE_RATIO of it
// at PUMP_RATED_FLOW_LPM, and keeps falling beyond. Floored at zero so an
// over-drawn pump reads 0 rather than negative.
export const pumpDischargeKPa = (shutoffKPa: number, flowLpm: number): number => {
  const droop = shutoffKPa * (1 - PUMP_RATED_PRESSURE_RATIO) * (flowLpm / PUMP_RATED_FLOW_LPM);
  return Math.max(0, shutoffKPa - droop);
};
