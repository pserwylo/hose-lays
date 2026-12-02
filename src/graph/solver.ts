import type {Edge, Node} from "@xyflow/react";
import type {Graph} from "./operations.ts";
import {
  BRANCH_DEFAULT_FLOW_LPM,
  HOSE_LENGTH_METERS,
  HYDRANT_STATIC_PRESSURE_KPA,
  PUMP_DEFAULT_PRESSURE_KPA,
  PUMP_MAX_PRESSURE_KPA,
} from "./constants.ts";
import type {BranchData, GatedYData, HydrantData, PumpData} from "./model.ts";
import type {Reading, Readings} from "./readings.ts";

export type SolvedNode = {
  inputKPa: number | null;
  outputKPa: number;
  flowLpm: number;
};

export type SolvedEdge = {
  flowLpm: number;
  lossKPa: number;
};

export type Solution = {
  nodes: Record<string, SolvedNode>;
  edges: Record<string, SolvedEdge>;
};

const DIAMETERS: Record<string, number> = {hose25: 25, hose38: 38, hose64: 64};
// Manually drawn connections arrive without a hose type; treat them as 64mm.
const DEFAULT_DIAMETER_MM = 64;

// Friction loss per 30m at a flow, from the rules of thumb in AGENTS.md. 25mm
// borrows the 38mm brackets; flows beyond the tabulated range clamp to the top
// bracket (38mm at 250 L/min starts the second bracket). Steps, not curves.
export const frictionLossPer30m = (diameterMm: number, flowLpm: number): number => {
  if (diameterMm <= 38) return flowLpm <= 250 ? 100 : 250;
  return flowLpm <= 500 ? 50 : 100;
};

const edgeDiameterMm = (type: string | undefined): number => DIAMETERS[type ?? ""] ?? DEFAULT_DIAMETER_MM;

const edgeLengthMeters = (edge: Edge): number => {
  const data = edge.data as {lengthMeters?: number} | undefined;
  return data?.lengthMeters ?? HOSE_LENGTH_METERS;
};

// An outlet whose gate is explicitly closed carries nothing downstream. A gate
// that is absent (or an appliance without gates) counts as open. Appliances with
// per-outlet gates: gated Ys on both ports, pumps on each of their four outlets.
const gatedTypes = new Set(["gatedY", "pump"]);

const outletClosed = (node: Node | undefined, handle: string | null | undefined): boolean => {
  if (!node || !gatedTypes.has(node.type ?? "")) return false;
  const gates = (node.data as GatedYData | PumpData).gates ?? {};
  return gates[handle ?? ""] === false;
};

const pushEdge = (map: Map<string, Edge[]>, key: string, edge: Edge) => {
  const list = map.get(key);
  if (list) list.push(edge);
  else map.set(key, [edge]);
};

// Flow-first solve: open branches set the demand, demand propagates upstream,
// losses follow from flow, and pressures follow from the losses.
export const solve = (graph: Graph): Solution => {
  const nodeById = new Map(graph.nodes.map((node) => [node.id, node]));
  const outgoing = new Map<string, Edge[]>();
  const incoming = new Map<string, Edge[]>();
  for (const edge of graph.edges) {
    pushEdge(outgoing, edge.source, edge);
    pushEdge(incoming, edge.target, edge);
  }

  // Flow drawn by a node and everything downstream of it.
  const demandMemo = new Map<string, number>();
  const demandActive = new Set<string>();
  const demand = (id: string): number => {
    const cached = demandMemo.get(id);
    if (cached !== undefined) return cached;
    if (demandActive.has(id)) return 0;

    demandActive.add(id);
    const node = nodeById.get(id);
    let value = 0;
    if (node?.type === "branch") {
      const data = node.data as BranchData;
      value = data.open ? data.flowLpm ?? BRANCH_DEFAULT_FLOW_LPM : 0;
    } else if (node) {
      for (const edge of outgoing.get(id) ?? []) {
        if (outletClosed(node, edge.sourceHandle)) continue;
        value += demand(edge.target);
      }
    }
    demandActive.delete(id);

    demandMemo.set(id, value);
    return value;
  };

  const edgeFlows = new Map<string, number>();
  const edgeLosses = new Map<string, number>();
  for (const edge of graph.edges) {
    const flow = outletClosed(nodeById.get(edge.source), edge.sourceHandle) ? 0 : demand(edge.target);
    edgeFlows.set(edge.id, flow);
    edgeLosses.set(edge.id, flow <= 0 ? 0 : frictionLossPer30m(edgeDiameterMm(edge.type), flow) * edgeLengthMeters(edge) / HOSE_LENGTH_METERS);
  }

  // A node's intake is the best arriving pressure: the strongest upstream output
  // minus that hose's loss, floored at zero so a starved run reads 0 not negative.
  const inputMemo = new Map<string, number | null>();
  const inputActive = new Set<string>();
  const inputPressure = (id: string): number | null => {
    if (inputMemo.has(id)) return inputMemo.get(id) ?? null;
    const feeds = incoming.get(id) ?? [];
    if (feeds.length === 0) {
      inputMemo.set(id, null);
      return null;
    }
    if (inputActive.has(id)) return 0;

    inputActive.add(id);
    let best: number | null = null;
    for (const edge of feeds) {
      const arrival = Math.max(0, outputAt(edge.source) - (edgeLosses.get(edge.id) ?? 0));
      if (best === null || arrival > best) best = arrival;
    }
    inputActive.delete(id);

    inputMemo.set(id, best);
    return best;
  };

  const outputMemo = new Map<string, number>();
  const outputActive = new Set<string>();
  function outputAt(id: string): number {
    if (outputMemo.has(id)) return outputMemo.get(id) ?? 0;
    if (outputActive.has(id)) return 0;

    outputActive.add(id);
    const node = nodeById.get(id);
    let value = 0;
    if (node?.type === "hydrant") {
      const data = node.data as HydrantData;
      value = data.on ? data.staticPressureKPa ?? HYDRANT_STATIC_PRESSURE_KPA : 0;
    } else if (node?.type === "pump") {
      const data = node.data as PumpData;
      // A running pump supplies from its own tank at the throttle setting,
      // regardless of intake; a stopped pump passes its intake through.
      value = data.on
        ? Math.min(data.outletPressureKPa ?? PUMP_DEFAULT_PRESSURE_KPA, PUMP_MAX_PRESSURE_KPA)
        : inputPressure(id) ?? 0;
    } else {
      value = inputPressure(id) ?? 0;
    }
    outputActive.delete(id);

    outputMemo.set(id, value);
    return value;
  }

  const nodes: Record<string, SolvedNode> = {};
  for (const node of graph.nodes) {
    nodes[node.id] = {
      inputKPa: inputPressure(node.id),
      outputKPa: outputAt(node.id),
      flowLpm: demand(node.id),
    };
  }

  const edges: Record<string, SolvedEdge> = {};
  for (const edge of graph.edges) {
    edges[edge.id] = {
      flowLpm: edgeFlows.get(edge.id) ?? 0,
      lossKPa: edgeLosses.get(edge.id) ?? 0,
    };
  }

  return {nodes, edges};
};

const kpa = (value: number | null): string => (value === null ? "—" : `${Math.round(value)} kPa`);
const lpm = (value: number): string => `${Math.round(value)} L/min`;

const nodeReading = (node: Node, solved: SolvedNode): Reading[] => {
  switch (node.type) {
    case "hydrant":
      return [
        {label: "Outlet pressure", value: kpa(solved.outputKPa)},
        {label: "Flow", value: lpm(solved.flowLpm)},
      ];
    case "pump":
      return [
        {label: "Inlet pressure", value: kpa(solved.inputKPa)},
        {label: "Outlet pressure", value: kpa(solved.outputKPa)},
        {label: "Flow", value: lpm(solved.flowLpm)},
      ];
    case "branch":
      return [{label: "Inlet pressure", value: kpa(solved.inputKPa)}];
    case "gatedY":
      return [
        {label: "Inlet pressure", value: kpa(solved.inputKPa)},
        {label: "Flow", value: lpm(solved.flowLpm)},
      ];
    case "openEnd":
      return [{label: "Pressure", value: kpa(solved.inputKPa)}];
    default:
      return [
        {label: "Pressure", value: kpa(solved.inputKPa)},
        {label: "Flow", value: lpm(solved.flowLpm)},
      ];
  }
};

// Solver output flattened into the label/value rows the UI renders, keyed by
// node and edge id.
export const toReadings = (graph: Graph, solution: Solution): Readings => {
  const readings: Readings = {};
  for (const node of graph.nodes) {
    const solved = solution.nodes[node.id];
    if (solved) readings[node.id] = nodeReading(node, solved);
  }
  for (const edge of graph.edges) {
    const solved = solution.edges[edge.id];
    if (!solved) continue;
    readings[edge.id] = [
      {label: "Flow", value: lpm(solved.flowLpm)},
      {label: "Friction loss", value: kpa(solved.lossKPa)},
    ];
  }
  return readings;
};
