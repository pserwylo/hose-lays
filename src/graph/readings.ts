import {createContext, useContext} from 'react';

// One label/value line in a status tooltip.
export type Reading = {
  label: string;
  value: string;
};

// Solver output keyed by node or edge id. Kept separate from node data so
// authored and derived state stay distinct (see model.ts).
export type Readings = Record<string, Reading[]>;

export type ReadingsContextValue = {
  // Whether status tooltips are drawn on nodes at all.
  showTooltips: boolean;
  // Whether solver-derived values (pressures, flow) are included.
  showDerived: boolean;
  readings: Readings;
};

export const ReadingsContext = createContext<ReadingsContextValue>({
  showTooltips: true,
  showDerived: false,
  readings: {},
});

export const useReadings = () => useContext(ReadingsContext);
