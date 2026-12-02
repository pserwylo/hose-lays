import {
  BRANCH_DEFAULT_FLOW_LPM,
  HYDRANT_STATIC_PRESSURE_KPA,
  PUMP_DEFAULT_PRESSURE_KPA,
} from "./constants.ts";

// Authored node state. Resolved pressure and friction loss are derived by the
// solver (flow-first: open branches set flow, losses and pressures follow), so
// they are deliberately not part of node data.

// Static output pressure of the hydrant; weaker mains supply less. `on` is the
// supply valve.
export type HydrantData = {
  on: boolean;
  staticPressureKPa: number;
};

// A running pump adds pressure over its intake, so discharge is independent of
// intake. In manual mode `outletPressureKPa` is the throttle (a shutoff
// pressure, see `pumpDischargeKPa`); in auto it is the target discharge the
// pump drives toward. Clamped to PUMP_MAX_PRESSURE_KPA by the solver. One gate
// per outlet port lets individual deliveries be shut down, keyed by port id
// (see nodePorts.pump).
export type PumpMode = 'manual' | 'auto';

export type PumpData = {
  on: boolean;
  mode: PumpMode;
  outletPressureKPa: number;
  gates: Record<string, boolean>;
};

export type BranchData = {
  open: boolean;
  // Dial setting: the flow the branch is rated to pass at
  // BRANCH_RATED_PRESSURE_KPA. Actual flow follows the pressure it receives, so
  // it is derived by the solver (see `solve` and `branchFlowLpm`), not authored.
  flowLpm: number;
};

// One gate per outlet port, keyed by port id (see nodePorts.gatedY).
export type GatedYData = {
  gates: Record<string, boolean>;
};

// Fresh authored data for a node type. Types with no authored state (coupling,
// openEnd) get an empty object.
export const defaultNodeData = (type: string): Record<string, unknown> => {
  switch (type) {
    case "hydrant":
      return {on: true, staticPressureKPa: HYDRANT_STATIC_PRESSURE_KPA};
    case "pump":
      return {
        on: false,
        mode: "manual",
        outletPressureKPa: PUMP_DEFAULT_PRESSURE_KPA,
        gates: {"outlet-1": true, "outlet-2": true, "outlet-3": true, "outlet-4": true},
      };
    case "branch":
      return {open: false, flowLpm: BRANCH_DEFAULT_FLOW_LPM};
    case "gatedY":
      return {gates: {"outlet-1": true, "outlet-2": true}};
    default:
      return {};
  }
};
