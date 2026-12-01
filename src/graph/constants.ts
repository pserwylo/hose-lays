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
export const BRANCH_DEFAULT_FLOW_LPM = 230;
export const BRANCH_MAX_FLOW_LPM = 500;
// Branch flow settings (L/min); "flush" is the fully open nozzle.
export const BRANCH_FLOWS = [
  {label: "115", flowLpm: 115},
  {label: "230", flowLpm: 230},
  {label: "360", flowLpm: 360},
  {label: "475", flowLpm: 475},
  {label: "Flush", flowLpm: BRANCH_MAX_FLOW_LPM},
];
