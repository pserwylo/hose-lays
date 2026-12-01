import type {Edge, Node} from "@xyflow/react";
import {getFreeOutlet} from "./components/nodes/utils.ts";
import {HOSE_LENGTH_METERS, PIXELS_PER_METER} from "./constants.ts";

export type Graph = {
  nodes: Node[];
  edges: Edge[];
};

export type AddHoseResult = {
  graph: Graph;
  // Flow position of the new terminal, for panning the viewport. Null when the
  // add was a no-op.
  focus: { x: number; y: number } | null;
};

const clearSelection = ({nodes, edges}: Graph): Graph => ({
  nodes: nodes.map((node) => (node.selected ? {...node, selected: false} : node)),
  edges: edges.map((edge) => (edge.selected ? {...edge, selected: false} : edge)),
});

// Appends an appliance at the legacy diagonal position and selects it.
export const addAppliance = (graph: Graph, type: string, index: number): Graph => {
  const cleared = clearSelection(graph);
  return {
    ...cleared,
    nodes: [
      ...cleared.nodes,
      {id: `${type}-${index}`, type, position: {x: index * 40, y: index * 40}, data: {}, selected: true},
    ],
  };
};

// Lays one length of hose from the selected anchor to a new open end, selecting
// the hose so the run can be extended next. No-op without an anchor that has a
// free outlet.
export const addHose = (graph: Graph, type: string, index: number): AddHoseResult => {
  const anchor = graph.nodes.find((node) => node.selected);
  const sourceHandle = anchor ? getFreeOutlet(anchor, graph.edges) : undefined;
  if (!anchor || sourceHandle === undefined) return {graph, focus: null};

  const cleared = clearSelection(graph);
  const target = `openEnd-${index}`;
  const position = {
    x: anchor.position.x + ((index % 3) - 1) * 20,
    y: anchor.position.y + HOSE_LENGTH_METERS * PIXELS_PER_METER,
  };

  return {
    graph: {
      nodes: [...cleared.nodes, {id: target, type: 'openEnd', position, data: {}}],
      edges: [
        ...cleared.edges,
        {
          id: `${type}-${index}`,
          type,
          source: anchor.id,
          sourceHandle,
          target,
          targetHandle: null,
          data: {lengthMeters: HOSE_LENGTH_METERS},
          selected: true,
        },
      ],
    },
    focus: position,
  };
};
