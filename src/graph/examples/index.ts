import emptyExample from "./emptyExample.tsx";
import hydrantSupply from "./hydrantSupply.tsx";
import oneLine2Lengths from "./oneLine2Lengths.tsx";
import oneLine3Lengths from "./oneLine3Lengths.tsx";
import oneLine4Lengths from "./oneLine4Lengths.tsx";
import compareThePair from "./compareThePair.tsx";
import compareThePairTwoLines from "./compareThePairTwoLines.tsx";
import type {Graph} from "../operations.ts";

export type Example = {
  id: string;
  label: string;
  summary?: string;
  graph: Graph;
};

const examples: Example[] = [
  {id: 'empty', label: 'Empty canvas', graph: emptyExample},
  {id: 'comparePair', label: 'Compare the pair', summary: 'One attack line', graph: compareThePair},
  {id: 'comparePairTwo', label: 'Compare the pair', summary: 'Two attack lines', graph: compareThePairTwoLines},
  {id: 'oneLine2', label: 'One line, 2 lengths', summary: 'Of 38mm hose', graph: oneLine2Lengths},
  {id: 'oneLine3', label: 'One line, 3 lengths', summary: 'Of 38mm hose', graph: oneLine3Lengths},
  {id: 'oneLine4', label: 'One line, 4 lengths', summary: 'Of 38mm hose', graph: oneLine4Lengths},
  {id: 'hydrantSupply', label: 'Sourcing water', summary: 'From a hydrant', graph: hydrantSupply},
];

export const defaultExampleId = 'hydrantSupply';

export function findExample(id: string | null | undefined): Example | undefined {
  return examples.find((example) => example.id === id);
}

// Deep links carry just the example id in the fragment (#oneLine3), so they
// resolve the same under GitHub Pages' base path and the local dev server.
export function exampleFromHash(hash: string): Example | undefined {
  return findExample(hash.replace(/^#/, ''));
}

export default examples;
