import type {Graph} from "./operations.ts";

// Undo/redo snapshots. Only structural edits (nodes/edges added or removed)
// become undo steps; dragging and selection replace the present silently.
export type History = {
  past: Graph[];
  present: Graph;
  future: Graph[];
};

export const createHistory = (present: Graph): History => ({past: [], present, future: []});

// Record the new present. A structural edit (node/edge added or removed) pushes
// the previous state onto the undo stack and drops any redo stack; a silent edit
// (drag, selection) just replaces the present in place.
export const commit = (history: History, present: Graph, structural: boolean): History => {
  if (present === history.present) return history;
  if (!structural) return {...history, present};
  return {past: [...history.past, history.present], present, future: []};
};

export const undo = (history: History): History => {
  const previous = history.past[history.past.length - 1];
  if (previous === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
};

export const redo = (history: History): History => {
  const next = history.future[0];
  if (next === undefined) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
};
