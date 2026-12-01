import {Edge, Node} from "@xyflow/react";
import {defaultNodeData} from "../model.ts";

const basicExample = {
  nodes: [
    { id: 'hydrant', type: 'hydrant', position: { x: 0, y: 0 }, data: defaultNodeData('hydrant') },
    { id: 'pump', type: 'pump', position: { x: 20, y: 100 }, data: {...defaultNodeData('pump'), on: true} },
    { id: '64-64', type: 'coupling', position: { x: 40, y: 200 }, data: defaultNodeData('coupling') },
    { id: 'gated-y', type: 'gatedY', position: { x: 60, y: 300 }, data: defaultNodeData('gatedY') },
    { id: 'branch', type: 'branch', position: { x: 80, y: 400 }, data: {...defaultNodeData('branch'), open: true} },
  ] as Node[],
  edges: [
    { id: 'hydrant-pump', type: 'hose64', source: 'hydrant', target: 'pump' },
    { id: 'first-64', type: 'hose64', source: 'pump', target: '64-64' },
    { id: 'second-64', type: 'hose64', source: '64-64', target: 'gated-y' },
    { id: 'first-38', type: 'hose38', source: 'gated-y', target: 'branch' },
  ] as Edge[],
}

export default basicExample;
