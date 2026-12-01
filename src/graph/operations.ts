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

// Selection is the anchor: a selected node, or the open end targeted by a
// selected hose. Returns null when neither is an addable anchor.
const resolveAnchor = ({nodes, edges}: Graph): Node | null => {
  const selectedNode = nodes.find((node) => node.selected);
  if (selectedNode) return selectedNode;

  const selectedEdge = edges.find((edge) => edge.selected);
  if (!selectedEdge) return null;

  const target = nodes.find((node) => node.id === selectedEdge.target);
  return target?.type === 'openEnd' ? target : null;
};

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
// the hose so the run can be extended next. When the anchor is an open end it
// becomes the coupling at the seam, with a fresh open end appended downstream.
// No-op without an addable anchor.
export const addHose = (graph: Graph, type: string, index: number): AddHoseResult => {
  const anchor = resolveAnchor(graph);
  if (!anchor) return {graph, focus: null};

  const sourceHandle = anchor.type === 'openEnd' ? null : getFreeOutlet(anchor, graph.edges);
  if (sourceHandle === undefined) return {graph, focus: null};

  const cleared = clearSelection(graph);
  const target = `openEnd-${index}`;
  const position = {
    x: anchor.position.x + ((index % 3) - 1) * 20,
    y: anchor.position.y + HOSE_LENGTH_METERS * PIXELS_PER_METER,
  };
  const nodes = anchor.type === 'openEnd'
    ? cleared.nodes.map((node) => (node.id === anchor.id ? {...node, type: 'coupling'} : node))
    : cleared.nodes;

  return {
    graph: {
      nodes: [...nodes, {id: target, type: 'openEnd', position, data: {}}],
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
