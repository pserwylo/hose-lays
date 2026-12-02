import {Edge, Node} from "@xyflow/react";
import {defaultNodeData} from "../model.ts";

const compareThePair = {
  nodes: [
    { id: 'pump-38', type: 'pump', position: { x: 0, y: 0 }, data: {...defaultNodeData('pump'), on: true, outletPressureKPa: 1100} },
    { id: '38-a1', type: 'coupling', position: { x: 0, y: 120 }, data: defaultNodeData('coupling') },
    { id: '38-a2', type: 'coupling', position: { x: 0, y: 240 }, data: defaultNodeData('coupling') },
    { id: 'branch-38', type: 'branch', position: { x: 0, y: 360 }, data: {...defaultNodeData('branch'), open: true, flowLpm: 360} },

    { id: 'pump-64', type: 'pump', position: { x: 220, y: 0 }, data: {...defaultNodeData('pump'), on: true, outletPressureKPa: 1100} },
    { id: '64-b1', type: 'coupling', position: { x: 220, y: 120 }, data: defaultNodeData('coupling') },
    { id: '64-b2', type: 'coupling', position: { x: 220, y: 240 }, data: defaultNodeData('coupling') },
    { id: 'branch-64', type: 'branch', position: { x: 220, y: 360 }, data: {...defaultNodeData('branch'), open: true, flowLpm: 360} },
  ] as Node[],
  edges: [
    { id: '38-1', type: 'hose38', source: 'pump-38', target: '38-a1' },
    { id: '38-2', type: 'hose38', source: '38-a1', target: '38-a2' },
    { id: '38-3', type: 'hose38', source: '38-a2', target: 'branch-38' },

    { id: '64-1', type: 'hose64', source: 'pump-64', target: '64-b1' },
    { id: '64-2', type: 'hose64', source: '64-b1', target: '64-b2' },
    { id: '38-4', type: 'hose38', source: '64-b2', target: 'branch-64' },
  ] as Edge[],
}

export default compareThePair;
