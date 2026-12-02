import {Edge, Node} from "@xyflow/react";
import {defaultNodeData} from "../model.ts";

const hydrantSupply = {
  nodes: [
    { id: 'hydrant', type: 'hydrant', position: { x: 0, y: 0 }, data: {...defaultNodeData('hydrant'), staticPressureKPa: 500} },
    { id: '64-a', type: 'coupling', position: { x: 0, y: 120 }, data: defaultNodeData('coupling') },
    { id: '64-b', type: 'coupling', position: { x: 0, y: 240 }, data: defaultNodeData('coupling') },
    { id: 'pump', type: 'pump', position: { x: 0, y: 360 }, data: {...defaultNodeData('pump'), on: true} },
    { id: '38-a', type: 'coupling', position: { x: 0, y: 480 }, data: defaultNodeData('coupling') },
    { id: 'branch', type: 'branch', position: { x: 0, y: 600 }, data: {...defaultNodeData('branch'), open: true, flowLpm: 360} },
  ] as Node[],
  edges: [
    { id: 'supply-64-1', type: 'hose64', source: 'hydrant', sourceHandle: 'outlet-1', target: '64-a' },
    { id: 'supply-64-2', type: 'hose64', source: '64-a', target: '64-b' },
    { id: 'supply-64-3', type: 'hose64', source: '64-b', target: 'pump' },
    { id: 'attack-38-1', type: 'hose38', source: 'pump', sourceHandle: 'outlet-1', target: '38-a' },
    { id: 'attack-38-2', type: 'hose38', source: '38-a', target: 'branch' },
  ] as Edge[],
}

export default hydrantSupply;
