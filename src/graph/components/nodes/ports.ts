import type {Edge, Node} from "@xyflow/react";

// `null` represents a handle rendered without an id; React Flow then expects a
// null handle on any edge that connects to it.
export type PortId = string | null;

export type NodePorts = {
  inlets: PortId[];
  outlets: PortId[];
};

// Ordered: outlet order is the preference when picking a free outlet, inlet
// order is the preference when an open end is morphed into an appliance.
export const nodePorts: Record<string, NodePorts> = {
  hydrant: {inlets: [], outlets: ['outlet-1', 'outlet-2']},
  pump: {
    inlets: ['inlet-1', 'inlet-2', 'inlet-3', 'inlet-4'],
    outlets: ['outlet-1', 'outlet-2', 'outlet-3', 'outlet-4'],
  },
  gatedY: {inlets: ['inlet'], outlets: ['outlet-1', 'outlet-2']},
  branch: {inlets: [null], outlets: []},
  coupling: {inlets: [null], outlets: [null]},
  openEnd: {inlets: [null], outlets: [null]},
};

// First unused source handle, `null` when the free handle has no id, or
// `undefined` when the node has no free outlet to attach a hose to.
export const getFreeOutlet = (node: Node, edges: Edge[]): PortId | undefined => {
  const ports = nodePorts[node.type ?? ''];
  if (!ports) return undefined;

  const used = new Set(
    edges.filter((edge) => edge.source === node.id).map((edge) => edge.sourceHandle ?? null)
  );

  return ports.outlets.find((outlet) => !used.has(outlet));
};

// First unused target handle, `null` when the free handle has no id, or
// `undefined` when the node has no free inlet to attach a hose to.
export const getFreeInlet = (node: Node, edges: Edge[]): PortId | undefined => {
  const ports = nodePorts[node.type ?? ''];
  if (!ports) return undefined;

  const used = new Set(
    edges.filter((edge) => edge.target === node.id).map((edge) => edge.targetHandle ?? null)
  );

  return ports.inlets.find((inlet) => !used.has(inlet));
};

const applianceTypes = new Set(['hydrant', 'pump', 'gatedY', 'branch']);

// A real appliance, as opposed to an `openEnd` placeholder or a derived
// `coupling` seam.
export const isAppliance = (node: Node): boolean => applianceTypes.has(node.type ?? '');

// Inlet an inbound hose attaches to when this type replaces an open end.
// `undefined` means the type has no inlet and cannot be morphed into.
export const firstInlet = (type: string): PortId | undefined => nodePorts[type]?.inlets[0];
