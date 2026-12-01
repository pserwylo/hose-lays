import {
  BRANCH_DEFAULT_FLOW_LPM,
  HYDRANT_STATIC_PRESSURE_KPA,
  PUMP_DEFAULT_PRESSURE_KPA,
} from "./constants.ts";

// Authored node state. Resolved pressure and friction loss are derived by the
// solver (flow-first: open branches set flow, losses and pressures follow), so
// they are deliberately not part of node data.

// Static output pressure of the hydrant; weaker mains supply less.
export type HydrantData = {
  staticPressureKPa: number;
};

// A running pump adds pressure over its intake, so discharge is independent of
// intake. `outletPressureKPa` is clamped to PUMP_MAX_PRESSURE_KPA by the solver.
export type PumpData = {
  on: boolean;
  outletPressureKPa: number;
};

export type BranchData = {
  open: boolean;
  flowLpm: number;
};

// Fresh authored data for a node type. Types with no authored state (coupling,
// openEnd, gatedY) get an empty object.
export const defaultNodeData = (type: string): Record<string, unknown> => {
  switch (type) {
    case "hydrant":
      return {staticPressureKPa: HYDRANT_STATIC_PRESSURE_KPA};
    case "pump":
      return {on: false, outletPressureKPa: PUMP_DEFAULT_PRESSURE_KPA};
    case "branch":
      return {open: false, flowLpm: BRANCH_DEFAULT_FLOW_LPM};
    default:
      return {};
  }
};
