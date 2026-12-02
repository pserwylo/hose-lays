import {Edge, Node} from "@xyflow/react";
import {defaultNodeData} from "../model.ts";

const compareThePairTwoLines = {
  nodes: [
    { id: 'twin-pump', type: 'pump', position: { x: 0, y: 0 }, data: {...defaultNodeData('pump'), on: true, outletPressureKPa: 1100} },
    { id: 'twin-a1', type: 'coupling', position: { x: -100, y: 120 }, data: defaultNodeData('coupling') },
    { id: 'twin-branch-a', type: 'branch', position: { x: -100, y: 240 }, data: {...defaultNodeData('branch'), open: true, flowLpm: 360} },
    { id: 'twin-b1', type: 'coupling', position: { x: 100, y: 120 }, data: defaultNodeData('coupling') },
    { id: 'twin-branch-b', type: 'branch', position: { x: 100, y: 240 }, data: {...defaultNodeData('branch'), open: true, flowLpm: 360} },

    { id: 'wye-pump', type: 'pump', position: { x: 340, y: 0 }, data: {...defaultNodeData('pump'), on: true, outletPressureKPa: 1100} },
    { id: 'wye-gated', type: 'gatedY', position: { x: 340, y: 120 }, data: defaultNodeData('gatedY') },
    { id: 'wye-branch-a', type: 'branch', position: { x: 240, y: 240 }, data: {...defaultNodeData('branch'), open: true, flowLpm: 360} },
    { id: 'wye-branch-b', type: 'branch', position: { x: 440, y: 240 }, data: {...defaultNodeData('branch'), open: true, flowLpm: 360} },
  ] as Node[],
  edges: [
    { id: 'twin-38-1', type: 'hose38', source: 'twin-pump', sourceHandle: 'outlet-1', target: 'twin-a1' },
    { id: 'twin-38-2', type: 'hose38', source: 'twin-a1', target: 'twin-branch-a' },
    { id: 'twin-38-3', type: 'hose38', source: 'twin-pump', sourceHandle: 'outlet-2', target: 'twin-b1' },
    { id: 'twin-38-4', type: 'hose38', source: 'twin-b1', target: 'twin-branch-b' },

    { id: 'wye-64-1', type: 'hose64', source: 'wye-pump', sourceHandle: 'outlet-1', target: 'wye-gated' },
    { id: 'wye-38-1', type: 'hose38', source: 'wye-gated', sourceHandle: 'outlet-1', target: 'wye-branch-a' },
    { id: 'wye-38-2', type: 'hose38', source: 'wye-gated', sourceHandle: 'outlet-2', target: 'wye-branch-b' },
  ] as Edge[],
}

export default compareThePairTwoLines;
