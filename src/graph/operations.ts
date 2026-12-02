import type {Edge, Node} from "@xyflow/react";
import {firstInlet, getFreeOutlet, isAppliance, nodePorts, type PortId} from "./components/nodes/ports.ts";
import {HOSE_LENGTH_METERS, OUTLET_SPACING, PIXELS_PER_METER} from "./constants.ts";
import {defaultNodeData} from "./model.ts";

export type Graph = {
  nodes: Node[];
  edges: Edge[];
};

export type GraphUpdate = {
  graph: Graph;
  // Flow position of a newly placed terminal, for panning the viewport.
  focus: { x: number; y: number } | null;
};

// Horizontal offset for a hose leaving `outlet`, so parallel runs fan out
// under the anchor instead of stacking on top of each other. The first outlet
// sits directly beneath the node; later outlets step across in order.
const outletOffset = (anchor: Node, outlet: PortId): number => {
  const outlets = nodePorts[anchor.type ?? '']?.outlets ?? [];
  const index = outlets.indexOf(outlet);
  return index < 0 ? 0 : index * OUTLET_SPACING;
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

// Appliances that supply their own water, so they can seed a lay on a blank
// canvas without an upstream anchor.
const BOOTSTRAP_TYPES = new Set(['hydrant', 'pump']);

// Bootstraps a water source (hydrant or pump) on a blank canvas, morphs the
// anchor's open end into the requested appliance, or appends the appliance to a
// real appliance anchor and connects it with a 64mm hose. Returns null when the
// anchor cannot take the appliance.
export const addAppliance = (graph: Graph, type: string, index: number): GraphUpdate | null => {
  const anchor = resolveAnchor(graph);

  if (!anchor) {
    if (!BOOTSTRAP_TYPES.has(type)) return null;

    const cleared = clearSelection(graph);
    return {
      graph: {
        ...cleared,
        nodes: [
          ...cleared.nodes,
          {id: `${type}-${index}`, type, position: {x: index * 40, y: index * 40}, data: defaultNodeData(type), selected: true},
        ],
      },
      focus: null,
    };
  }

  // Morph a dangling open end into the appliance; its inbound hose is already laid.
  if (anchor.type === 'openEnd') {
    const inlet = firstInlet(type);
    if (inlet === undefined) return null;

    const cleared = clearSelection(graph);
    return {
      graph: {
        nodes: cleared.nodes.map((node) => (node.id === anchor.id ? {...node, type, data: defaultNodeData(type), selected: true} : node)),
        edges: cleared.edges.map((edge) => (edge.target === anchor.id ? {...edge, targetHandle: inlet} : edge)),
      },
      focus: null,
    };
  }

  // A real appliance anchor: drop the new appliance downstream and lay a 64mm
  // hose from the anchor's first free outlet to the new appliance's inlet.
  if (!isAppliance(anchor)) return null;
  const inlet = firstInlet(type);
  if (inlet === undefined) return null;
  const sourceHandle = getFreeOutlet(anchor, graph.edges);
  if (sourceHandle === undefined) return null;

  const cleared = clearSelection(graph);
  const target = `${type}-${index}`;
  const position = {
    x: anchor.position.x + outletOffset(anchor, sourceHandle),
    y: anchor.position.y + HOSE_LENGTH_METERS * PIXELS_PER_METER,
  };
  return {
    graph: {
      nodes: [...cleared.nodes, {id: target, type, position, data: defaultNodeData(type), selected: true}],
      edges: [
        ...cleared.edges,
        {
          id: `hose64-${index}`,
          type: 'hose64',
          source: anchor.id,
          sourceHandle,
          target,
          targetHandle: inlet,
          data: {lengthMeters: HOSE_LENGTH_METERS},
          selected: false,
        },
      ],
    },
    focus: position,
  };
};

// Whether `addAppliance` would succeed for the current selection. Mirrors the
// guards below so the UI can disable adds that would be no-ops: a blank canvas
// takes a water source (hydrant or pump), an open end morphs into any appliance
// with an inlet, and a real appliance appends any appliance with an inlet while
// it has a free outlet.
export const canAddAppliance = (graph: Graph, type: string): boolean => {
  const anchor = resolveAnchor(graph);
  if (!anchor) return BOOTSTRAP_TYPES.has(type);
  if (firstInlet(type) === undefined) return false;
  if (anchor.type === 'openEnd') return true;

  return isAppliance(anchor) && getFreeOutlet(anchor, graph.edges) !== undefined;
};

// Every node reachable downstream of `startId` by following hose edges, grouped
// so the whole run can be shifted together when a coupling is spliced in.
const downstreamNodeIds = (graph: Graph, startId: string): Set<string> => {
  const reached = new Set<string>();
  const queue = [startId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (reached.has(current)) continue;
    reached.add(current);
    for (const edge of graph.edges) {
      if (edge.source === current && !reached.has(edge.target)) queue.push(edge.target);
    }
  }
  return reached;
};

// A run ends at a real appliance when, following couplings downstream from the
// selected hose's target, we reach an appliance with an inlet.
const runsToAppliance = (graph: Graph, startId: string): boolean => {
  for (const id of downstreamNodeIds(graph, startId)) {
    const node = graph.nodes.find((candidate) => candidate.id === id);
    if (node && isAppliance(node) && firstInlet(node.type ?? '') !== undefined) return true;
  }
  return false;
};

// Whether `addHose` would succeed for the current selection: an open end, a real
// appliance with a free outlet, or a selected hose (which either extends the run
// from a dangling open end or splices a coupling into a run that reaches an
// appliance downstream).
export const canAddHose = (graph: Graph): boolean => {
  const anchor = resolveAnchor(graph);
  if (!anchor) {
    const edge = graph.edges.find((candidate) => candidate.selected);
    const target = edge && graph.nodes.find((node) => node.id === edge.target);
    return Boolean(edge && target && runsToAppliance(graph, target.id));
  }

  if (anchor.type === 'openEnd') return true;
  return getFreeOutlet(anchor, graph.edges) !== undefined;
};

// A selected hose that sits upstream of an appliance splices at its downstream
// end: the hose is retargeted onto a new coupling, everything from that seam
// downstream shifts one hose length, and a fresh hose runs from the coupling
// into the node the hose used to feed. Works for any hose in the run, so a
// Hydrant -> 64 -> 64 -> 64 -> pump lay can extend any of its three hoses.
// Returns null when the selection is not such a hose.
const extendAtAppliance = (graph: Graph, type: string, index: number): GraphUpdate | null => {
  const edge = graph.edges.find((candidate) => candidate.selected);
  const target = edge && graph.nodes.find((node) => node.id === edge.target);
  if (!edge || !target || !runsToAppliance(graph, target.id)) {
    return null;
  }

  const cleared = clearSelection(graph);
  const coupling = `coupling-${index}`;
  const position = {...target.position};
  const downstream = {
    x: target.position.x,
    y: target.position.y + HOSE_LENGTH_METERS * PIXELS_PER_METER,
  };
  const shifted = downstreamNodeIds(graph, target.id);
  return {
    graph: {
      nodes: [
        ...cleared.nodes.map((node) =>
          shifted.has(node.id) ? {...node, position: {...node.position, y: node.position.y + HOSE_LENGTH_METERS * PIXELS_PER_METER}} : node
        ),
        {id: coupling, type: 'coupling', position, data: defaultNodeData('coupling')},
      ],
      edges: [
        ...cleared.edges.map((candidate) =>
          candidate.id === edge.id ? {...candidate, target: coupling, targetHandle: null} : candidate
        ),
        {
          id: `${type}-${index}`,
          type,
          source: coupling,
          sourceHandle: null,
          target: target.id,
          targetHandle: edge.targetHandle ?? null,
          data: {lengthMeters: HOSE_LENGTH_METERS},
          selected: true,
        },
      ],
    },
    focus: downstream,
  };
};

// Lays one length of hose from the selected anchor to a new open end, selecting
// the hose so the run can be extended next. When the anchor is an open end it
// becomes the coupling at the seam, with a fresh open end appended downstream.
// Returns null when the anchor cannot take a hose.
export const addHose = (graph: Graph, type: string, index: number): GraphUpdate | null => {
  const anchor = resolveAnchor(graph);
  if (!anchor) return extendAtAppliance(graph, type, index);

  const sourceHandle = anchor.type === 'openEnd' ? null : getFreeOutlet(anchor, graph.edges);
  if (sourceHandle === undefined) return null;

  const cleared = clearSelection(graph);
  const target = `openEnd-${index}`;
  const position = {
    x: anchor.position.x + outletOffset(anchor, sourceHandle),
    y: anchor.position.y + HOSE_LENGTH_METERS * PIXELS_PER_METER,
  };
  const nodes = anchor.type === 'openEnd'
    ? cleared.nodes.map((node) => (node.id === anchor.id ? {...node, type: 'coupling'} : node))
    : cleared.nodes;

  return {
    graph: {
      nodes: [...nodes, {id: target, type: 'openEnd', position, data: defaultNodeData('openEnd')}],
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
