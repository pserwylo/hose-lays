import type {Edge, Node} from '@xyflow/react';

export const isFixed = (node: Node) => {
  if (node.type === 'hydrant' || node.type === 'pump') {
    return true;
  }

  return false;
}

// Source handles each appliance exposes, in preference order. `null` is a
// handle rendered without an id (a coupling's single outlet).
const sourceOutlets: Record<string, (string | null)[]> = {
  hydrant: ['outlet-1', 'outlet-2'],
  pump: ['outlet-1', 'outlet-2', 'outlet-3', 'outlet-4'],
  gatedY: ['outlet-1', 'outlet-2'],
  coupling: [null],
};

// Returns the first unused source handle, `null` if the free handle has no id,
// or `undefined` if the node has no free outlet to attach a hose to.
export const getFreeOutlet = (node: Node, edges: Edge[]): string | null | undefined => {
  const outlets = sourceOutlets[node.type ?? ''];
  if (!outlets) return undefined;

  const used = new Set(
    edges.filter((edge) => edge.source === node.id).map((edge) => edge.sourceHandle ?? null)
  );

  return outlets.find((outlet) => !used.has(outlet));
}

