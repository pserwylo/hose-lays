import type {Graph} from "./operations.ts";
import {
  PUMP_AUTO_LAG_SECONDS,
  PUMP_AUTO_RATE_KPA_PER_SECOND,
  PUMP_MAX_PRESSURE_KPA,
} from "./constants.ts";
import type {PumpData} from "./model.ts";
import {solve, type PumpThrottles} from "./solver.ts";

// Auto control runs once per tick. Each running auto pump reads the discharge its
// current throttle produces, compares it to the target the operator set, and
// moves the throttle toward closing that gap — but no faster than
// PUMP_AUTO_RATE_KPA_PER_SECOND, so there is a visible window where the system
// is under- or over-pressured before the pump catches up. The discharge it acts
// on is filtered over PUMP_AUTO_LAG_SECONDS, so it also takes a moment to notice
// a change at all. Manual pumps are left alone: the operator is their loop.

export type PumpRuntime = {
  // Live shutoff pressure the pump is currently set to.
  throttleKPa: number;
  // Low-passed discharge the loop is reacting to.
  observedKPa: number;
};

export type PumpRuntimes = Record<string, PumpRuntime>;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

// Exactly the live throttles the solver needs, so runtime state (which also
// carries the filter memory) stays out of the solver's interface.
export const toThrottles = (runtimes: PumpRuntimes): PumpThrottles =>
  Object.fromEntries(Object.entries(runtimes).map(([id, runtime]) => [id, runtime.throttleKPa]));

// Advances every auto pump by one tick. `runtimes` is the live state from the
// previous tick; pumps not in it start from their authored setting. Returns the
// next runtimes plus whether anything is still moving, so the caller can stop
// ticking once the system has settled.
export const stepRuntimes = (
  graph: Graph,
  runtimes: PumpRuntimes,
  dtSeconds: number
): {runtimes: PumpRuntimes; moving: boolean} => {
  const solution = solve(graph, toThrottles(runtimes));
  const next: PumpRuntimes = {};
  let moving = false;

  for (const node of graph.nodes) {
    if (node.type !== "pump") continue;
    const data = node.data as PumpData;
    if (!data.on || data.mode !== "auto") continue;

    const previous = runtimes[node.id];
    const throttle = previous?.throttleKPa ?? data.outletPressureKPa;
    const discharge = solution.nodes[node.id]?.outputKPa ?? 0;

    // First-order lag: the pump notices a fraction of the gap between what it
    // last believed and what is actually there now.
    const alpha = PUMP_AUTO_LAG_SECONDS <= 0 ? 1 : Math.min(1, dtSeconds / PUMP_AUTO_LAG_SECONDS);
    const observed = previous ? previous.observedKPa + alpha * (discharge - previous.observedKPa) : discharge;

    const error = data.outletPressureKPa - observed;
    const maxStep = PUMP_AUTO_RATE_KPA_PER_SECOND * dtSeconds;
    const updated = clamp(throttle + clamp(error, -maxStep, maxStep), 0, PUMP_MAX_PRESSURE_KPA);

    next[node.id] = {throttleKPa: updated, observedKPa: observed};
    // Still converging while the *actual* discharge is off target. The filtered
    // signal can reach the target before the plant does, so checking the error
    // against it would stop the loop early.
    if (Math.abs(data.outletPressureKPa - discharge) > 1) moving = true;
  }

  return {runtimes: next, moving};
};

// Whether any pump is in auto and running, i.e. whether the loop needs to tick.
export const hasAutoPump = (graph: Graph): boolean =>
  graph.nodes.some((node) => {
    if (node.type !== "pump") return false;
    const data = node.data as PumpData;
    return data.on && data.mode === "auto";
  });
