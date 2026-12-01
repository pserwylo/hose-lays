import type {Edge, Node} from "@xyflow/react";
import {firstInlet, getFreeOutlet} from "./components/nodes/ports.ts";
import {HOSE_LENGTH_METERS, PIXELS_PER_METER} from "./constants.ts";

export type Graph = {
  nodes: Node[];
  edges: Edge[];
};

export type GraphUpdate = {
  graph: Graph;
  // Flow position of a newly placed terminal, for panning the viewport.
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

// Bootstraps a hydrant on a blank canvas, or morphs the anchor's open end into
// the requested appliance and points its inbound hose at a real inlet. Returns
// null when the anchor cannot take the appliance.
export const addAppliance = (graph: Graph, type: string, index: number): GraphUpdate | null => {
  const anchor = resolveAnchor(graph);

  if (!anchor) {
    if (type !== 'hydrant') return null;

    const cleared = clearSelection(graph);
    return {
      graph: {
        ...cleared,
        nodes: [
          ...cleared.nodes,
          {id: `${type}-${index}`, type, position: {x: index * 40, y: index * 40}, data: {}, selected: true},
        ],
      },
      focus: null,
    };
  }

  if (anchor.type !== 'openEnd') return null;
  const inlet = firstInlet(type);
  if (inlet === undefined) return null;

  const cleared = clearSelection(graph);
  return {
    graph: {
      nodes: cleared.nodes.map((node) => (node.id === anchor.id ? {...node, type, selected: true} : node)),
      edges: cleared.edges.map((edge) => (edge.target === anchor.id ? {...edge, targetHandle: inlet} : edge)),
    },
    focus: null,
  };
};

// Lays one length of hose from the selected anchor to a new open end, selecting
// the hose so the run can be extended next. When the anchor is an open end it
// becomes the coupling at the seam, with a fresh open end appended downstream.
// Returns null when the anchor cannot take a hose.
export const addHose = (graph: Graph, type: string, index: number): GraphUpdate | null => {
  const anchor = resolveAnchor(graph);
  if (!anchor) return null;

  const sourceHandle = anchor.type === 'openEnd' ? null : getFreeOutlet(anchor, graph.edges);
  if (sourceHandle === undefined) return null;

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
