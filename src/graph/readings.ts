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
  showDerived: boolean;
  readings: Readings;
};

export const ReadingsContext = createContext<ReadingsContextValue>({
  showDerived: false,
  readings: {},
});

export const useReadings = () => useContext(ReadingsContext);
