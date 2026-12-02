import {Edge, Node} from "@xyflow/react";
import {defaultNodeData} from "../model.ts";

const oneLine4Lengths = {
  nodes: [
    { id: 'pump', type: 'pump', position: { x: 0, y: 0 }, data: {...defaultNodeData('pump'), on: true, outletPressureKPa: 850} },
    { id: 'coupling-1', type: 'coupling', position: { x: 0, y: 120 }, data: defaultNodeData('coupling') },
    { id: 'coupling-2', type: 'coupling', position: { x: 0, y: 240 }, data: defaultNodeData('coupling') },
    { id: 'coupling-3', type: 'coupling', position: { x: 0, y: 360 }, data: defaultNodeData('coupling') },
    { id: 'branch', type: 'branch', position: { x: 0, y: 480 }, data: {...defaultNodeData('branch'), open: true, flowLpm: 360} },
  ] as Node[],
  edges: [
    { id: 'first-38', type: 'hose38', source: 'pump', target: 'coupling-1' },
    { id: 'second-38', type: 'hose38', source: 'coupling-1', target: 'coupling-2' },
    { id: 'third-38', type: 'hose38', source: 'coupling-2', target: 'coupling-3' },
    { id: 'fourth-38', type: 'hose38', source: 'coupling-3', target: 'branch' },
  ] as Edge[],
}

export default oneLine4Lengths;
