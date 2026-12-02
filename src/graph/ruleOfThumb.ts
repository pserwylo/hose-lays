import type {Edge, Node} from "@xyflow/react";
import {FRICTION_BRACKETS, HOSE_LENGTH_METERS, type FrictionBracket} from "./constants.ts";
import type {Graph} from "./operations.ts";
import type {Solution} from "./solver.ts";

// The back-of-the-envelope calculation a firefighter does on the fireground,
// alongside the solver's answer. The solver interpolates a smooth curve (see
// `frictionLossPer30m`); a person picks the bracket their flow falls in and
// multiplies by the number of lengths. Showing both lets them check their mental
// arithmetic, and see where the shortcut is conservative and where it undersells
// the loss.

// One diameter's worth of the run, worked out at the run's flow.
export type RuleOfThumbBand = {
  sizeLabel: string;
  bracketLabel: string;
  perLengthKPa: number;
  lengths: number;
  totalKPa: number;
};

export type RuleOfThumb = {
  bands: RuleOfThumbBand[];
  // Rule total across every band, and what the solver actually lost.
  totalKPa: number;
  actualKPa: number;
  // How the rule compares to reality, which is the point of the exercise.
  comparison: 'conservative' | 'accurate' | 'optimistic';
};

const DIAMETERS: Record<string, number> = {hose25: 25, hose38: 38, hose64: 64};

const sizeLabel = (type: string | undefined): string => {
  const mm = DIAMETERS[type ?? ''];
  return mm ? `${mm}mm` : '64mm';
};

const bracketsFor = (diameterMm: number): FrictionBracket[] =>
  FRICTION_BRACKETS[diameterMm <= 38 ? 'narrow' : 'wide'];

export const ruleBracket = (diameterMm: number, flowLpm: number): FrictionBracket => {
  const brackets = bracketsFor(diameterMm);
  return brackets.find((bracket) => flowLpm <= bracket.upToLpm) ?? brackets[brackets.length - 1];
};

const edgeLengths = (edge: Edge): number => {
  const data = edge.data as {lengthMeters?: number} | undefined;
  return (data?.lengthMeters ?? HOSE_LENGTH_METERS) / HOSE_LENGTH_METERS;
};

const round = (value: number): number => Math.round(value);

// Builds the rule-of-thumb comparison for a run: a single hose edge, or a whole
// branch run (every edge upstream of a branch). Lengths are grouped by diameter,
// since a run can change size at an appliance, and each band is charged its own
// bracket at the run's flow. Returns null when nothing is flowing.
export const ruleOfThumbFor = (
  graph: Graph,
  solution: Solution,
  selection: {edge?: Edge; node?: Node}
): RuleOfThumb | null => {
  const edges = selectionEdges(graph, selection);
  if (edges.length === 0) return null;

  // The run carries one flow; take it from the edge nearest the selection.
  const flow = solution.edges[edges[0].id]?.flowLpm ?? 0;
  if (flow <= 0) return null;

  // Group lengths by diameter, keeping first-seen order for a stable display.
  const byDiameter = new Map<string, {lengths: number; total: number}>();
  for (const edge of edges) {
    const size = sizeLabel(edge.type);
    const entry = byDiameter.get(size) ?? {lengths: 0, total: 0};
    entry.lengths += edgeLengths(edge);
    entry.total += solution.edges[edge.id]?.lossKPa ?? 0;
    byDiameter.set(size, entry);
  }

  const bands: RuleOfThumbBand[] = [];
  let totalKPa = 0;
  let actualKPa = 0;
  for (const [size, {lengths, total}] of byDiameter) {
    const diameterMm = Number.parseInt(size, 10);
    const bracket = ruleBracket(diameterMm, flow);
    const bandTotal = round(bracket.lossPer30mKPa * lengths);
    totalKPa += bandTotal;
    actualKPa += total;
    bands.push({
      sizeLabel: size,
      bracketLabel: `up to ${bracket.upToLpm} L/min`,
      perLengthKPa: bracket.lossPer30mKPa,
      lengths,
      totalKPa: bandTotal,
    });
  }
  actualKPa = round(actualKPa);

  // A few percent either way reads as "about right"; beyond that the rule is
  // either buying margin or hiding loss.
  const difference = totalKPa - actualKPa;
  const tolerance = Math.max(5, actualKPa * 0.05);
  const comparison = Math.abs(difference) <= tolerance ? 'accurate' : difference > 0 ? 'conservative' : 'optimistic';

  return {bands, totalKPa, actualKPa, comparison};
};

// A selected hose is just itself; a selected branch is the whole run feeding it.
const selectionEdges = (graph: Graph, {edge, node}: {edge?: Edge; node?: Node}): Edge[] => {
  if (edge) return [edge];
  if (!node) return [];

  // Walk upstream from the branch, collecting every hose on the way to the source.
  const incoming = new Map<string, Edge>();
  for (const candidate of graph.edges) incoming.set(candidate.target, candidate);

  const run: Edge[] = [];
  let current: Edge | undefined = incoming.get(node.id);
  const seen = new Set<string>();
  while (current && !seen.has(current.id)) {
    run.push(current);
    seen.add(current.id);
    current = incoming.get(current.source);
  }
  return run;
};
