import type {Edge, Node} from "@xyflow/react";
import type {Graph} from "./operations.ts";
import {
  BRANCH_DEFAULT_FLOW_LPM,
  branchFlowLpm,
  FRICTION_ANCHORS,
  HOSE_LENGTH_METERS,
  HYDRANT_STATIC_PRESSURE_KPA,
  PUMP_DEFAULT_PRESSURE_KPA,
  PUMP_MAX_PRESSURE_KPA,
  pumpDischargeKPa,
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

// Friction loss per 30m at a flow, interpolated between the anchors in
// AGENTS.md. A smooth curve keeps a pressure-driven branch on a single
// operating point; the old hard step could leave none at all. 25mm borrows the
// narrow anchors. The loss holds at the first anchor below its flow and follows
// the final segment above the last.
export const frictionLossPer30m = (diameterMm: number, flowLpm: number): number => {
  const anchors = FRICTION_ANCHORS[diameterMm <= 38 ? "narrow" : "wide"];
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (flowLpm <= first.flowLpm) return first.lossKPa;
  if (flowLpm >= last.flowLpm) {
    const segment = anchors[anchors.length - 2];
    const slope = (last.lossKPa - segment.lossKPa) / (last.flowLpm - segment.flowLpm);
    return last.lossKPa + slope * (flowLpm - last.flowLpm);
  }

  for (let i = 1; i < anchors.length; i++) {
    const upper = anchors[i];
    if (flowLpm <= upper.flowLpm) {
      const lower = anchors[i - 1];
      const fraction = (flowLpm - lower.flowLpm) / (upper.flowLpm - lower.flowLpm);
      return lower.lossKPa + fraction * (upper.lossKPa - lower.lossKPa);
    }
  }
  return last.lossKPa;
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

// Pressure-first solve with a relaxation loop. Open branches no longer fix their
// flow; instead each is an orifice whose flow follows the pressure it receives
// (Q = k*sqrt(P)), and that flow feeds back into the friction losses. Branch
// flow and inlet pressure are therefore mutually dependent, so we seed every
// open branch at its rated flow and iterate: recompute losses from the current
// flows, read each branch's resulting inlet pressure, derive its new flow, and
// repeat until the flows settle. The square-root law is well behaved, but the
// friction loss is a step function of flow, so a branch sitting on a bracket
// boundary makes the naive update oscillate; the flow is therefore relaxed
// toward each new value rather than snapped to it.
const MAX_ITERATIONS = 200;
const CONVERGENCE_LPM = 0.05;
const RELAXATION = 0.5;

// Opens the branch dial at whatever it is rated for; the loop corrects it.
const seededBranchFlow = (node: Node): number =>
  (node.data as BranchData).flowLpm ?? BRANCH_DEFAULT_FLOW_LPM;

// Live throttle (shutoff pressure) per pump id, overriding the authored value.
// Auto mode moves this over time; manual and the no-runtime case fall through to
// `outletPressureKPa`. Absent ids use the authored setting.
export type PumpThrottles = Record<string, number>;

export const solve = (graph: Graph, throttles: PumpThrottles = {}): Solution => {
  const nodeById = new Map(graph.nodes.map((node) => [node.id, node]));
  const outgoing = new Map<string, Edge[]>();
  const incoming = new Map<string, Edge[]>();
  for (const edge of graph.edges) {
    pushEdge(outgoing, edge.source, edge);
    pushEdge(incoming, edge.target, edge);
  }

  // Each open branch's current flow, keyed by node id. Seeded at the dial rating
  // and refined by the loop below.
  const branchFlows = new Map<string, number>();
  for (const node of graph.nodes) {
    if (node.type === "branch" && (node.data as BranchData).open) {
      branchFlows.set(node.id, seededBranchFlow(node));
    }
  }

  // Flow drawn by a node and everything downstream of it, from the current
  // branch flows. Branches are leaves that draw their own flow; other nodes sum
  // whatever their open outlets carry.
  const demandActive = new Set<string>();
  const demand = (id: string): number => {
    if (demandActive.has(id)) return 0;
    const node = nodeById.get(id);
    if (node?.type === "branch") return branchFlows.get(id) ?? 0;
    if (!node) return 0;

    demandActive.add(id);
    let value = 0;
    for (const edge of outgoing.get(id) ?? []) {
      if (outletClosed(node, edge.sourceHandle)) continue;
      value += demand(edge.target);
    }
    demandActive.delete(id);
    return value;
  };

  const edgeFlow = (edge: Edge): number =>
    outletClosed(nodeById.get(edge.source), edge.sourceHandle) ? 0 : demand(edge.target);

  const edgeLoss = (edge: Edge, flow: number): number =>
    flow <= 0 ? 0 : frictionLossPer30m(edgeDiameterMm(edge.type), flow) * edgeLengthMeters(edge) / HOSE_LENGTH_METERS;

  // Pressures follow from the current flows. A node's intake is the best
  // arriving pressure: the strongest upstream output minus that hose's loss,
  // floored at zero so a starved run reads 0 not negative.
  const inputActive = new Set<string>();
  const inputPressure = (id: string): number | null => {
    const feeds = incoming.get(id) ?? [];
    if (feeds.length === 0) return null;
    if (inputActive.has(id)) return 0;

    inputActive.add(id);
    let best: number | null = null;
    for (const edge of feeds) {
      const arrival = Math.max(0, outputAt(edge.source) - edgeLoss(edge, edgeFlow(edge)));
      if (best === null || arrival > best) best = arrival;
    }
    inputActive.delete(id);
    return best;
  };

  const outputActive = new Set<string>();
  function outputAt(id: string): number {
    if (outputActive.has(id)) return 0;
    const node = nodeById.get(id);
    if (!node) return 0;

    outputActive.add(id);
    let value: number;
    if (node.type === "hydrant") {
      const data = node.data as HydrantData;
      value = data.on ? data.staticPressureKPa ?? HYDRANT_STATIC_PRESSURE_KPA : 0;
    } else if (node.type === "pump") {
      const data = node.data as PumpData;
      // A running pump supplies from its own tank, its discharge sagging as it
      // moves more water; a stopped pump passes its intake through. The curve
      // uses the pump's own total flow, which the demand pass already knows.
      // Auto mode supplies a live throttle; otherwise the authored setting.
      const shutoff = throttles[id] ?? data.outletPressureKPa ?? PUMP_DEFAULT_PRESSURE_KPA;
      value = data.on
        ? Math.min(
            pumpDischargeKPa(shutoff, demand(id)),
            PUMP_MAX_PRESSURE_KPA
          )
        : inputPressure(id) ?? 0;
    } else {
      value = inputPressure(id) ?? 0;
    }
    outputActive.delete(id);
    return value;
  }

  // Relax the branch flows until they stop moving. Each pass recomputes the
  // branch's inlet pressure from the current flows, then eases its flow toward
  // the orifice law at that pressure. The easing is what keeps a branch on a
  // friction bracket boundary from flip-flopping between two losses.
  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    let largestChange = 0;
    const next = new Map(branchFlows);
    for (const [id, flow] of branchFlows) {
      const data = nodeById.get(id)?.data as BranchData | undefined;
      const pressure = inputPressure(id) ?? 0;
      const target = branchFlowLpm(data?.flowLpm ?? BRANCH_DEFAULT_FLOW_LPM, pressure);
      const revised = flow + RELAXATION * (target - flow);
      next.set(id, revised);
      largestChange = Math.max(largestChange, Math.abs(revised - flow));
    }
    for (const [id, flow] of next) branchFlows.set(id, flow);
    if (largestChange < CONVERGENCE_LPM) break;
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
    const flow = edgeFlow(edge);
    edges[edge.id] = {flowLpm: flow, lossKPa: edgeLoss(edge, flow)};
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
      return [
        {label: "Inlet pressure", value: kpa(solved.inputKPa)},
        {label: "Flow", value: lpm(solved.flowLpm)},
      ];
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
