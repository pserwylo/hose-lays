import emptyExample from "./emptyExample.tsx";
import basicExample from "./basicExample.tsx";
import oneLine2Lengths from "./oneLine2Lengths.tsx";
import oneLine3Lengths from "./oneLine3Lengths.tsx";
import oneLine4Lengths from "./oneLine4Lengths.tsx";
import compareThePair from "./compareThePair.tsx";
import type {Graph} from "../operations.ts";

export type Example = {
  id: string;
  label: string;
  graph: Graph;
};

const examples: Example[] = [
  {id: 'empty', label: 'Empty canvas', graph: emptyExample},
  {id: 'basic', label: 'Hydrant to branch', graph: basicExample},
  {id: 'oneLine2', label: 'One line, 2 lengths', graph: oneLine2Lengths},
  {id: 'oneLine3', label: 'One line, 3 lengths', graph: oneLine3Lengths},
  {id: 'oneLine4', label: 'One line, 4 lengths', graph: oneLine4Lengths},
  {id: 'comparePair', label: 'Compare the pair', graph: compareThePair},
];

export default examples;
