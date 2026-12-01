import "./App.css";
import {useState, useCallback, useRef} from 'react';
import {ReactFlow, addEdge, useReactFlow, OnNodesChange, OnEdgesChange, OnConnect} from '@xyflow/react';
import '@xyflow/react/style.css';
import {edgeTypes, nodeTypes} from "./graph/components";
import {getFreeOutlet} from "./graph/components/nodes/utils.ts";
import basicExample from "./graph/examples/emptyExample.tsx";
import AddMenu from "./components/AddMenu.tsx";
// import { useHoseForceLayout } from "./graph/springLayout.tsx";

const { nodes: initialNodes, edges: initialEdges } = basicExample;

export default function App() {
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);
  const nextNodeId = useRef(0);
  const { setCenter, getViewport } = useReactFlow();

  // const { syncDraggedNode } = useHoseForceLayout(nodes, edges, setNodes, true);

  const onNodesChange = useCallback<OnNodesChange>((changes) => setNodes((nodesSnapshot) => changes.applyTo(nodesSnapshot)), []);
  const onEdgesChange = useCallback<OnEdgesChange>((changes) => setEdges((edgesSnapshot) => changes.applyTo(edgesSnapshot)), []);
  const onConnect = useCallback<OnConnect>((params) => setEdges((edgesSnapshot) => addEdge(params, edgesSnapshot)), []);

  const addNode = useCallback((type: string) => {
    const index = nextNodeId.current++;
    setNodes((nodesSnapshot) => [
      ...nodesSnapshot.map((node) => (node.selected ? { ...node, selected: false } : node)),
      { id: `${type}-${index}`, type, position: { x: index * 40, y: index * 40 }, data: {}, selected: true },
    ]);
  }, []);

  const addHose = useCallback((type: string) => {
    const anchor = nodes.find((node) => node.selected);
    if (!anchor) return;

    const sourceHandle = getFreeOutlet(anchor, edges);
    if (sourceHandle === undefined) return;

    const index = nextNodeId.current++;
    const openEndId = `openEnd-${index}`;
    const position = {
      x: anchor.position.x + ((index % 3) - 1) * 20,
      y: anchor.position.y + 120,
    };

    setNodes((nodesSnapshot) => [
      ...nodesSnapshot.map((node) => (node.selected ? { ...node, selected: false } : node)),
      { id: openEndId, type: 'openEnd', position, data: {} },
    ]);
    setEdges((edgesSnapshot) => [
      ...edgesSnapshot.map((edge) => (edge.selected ? { ...edge, selected: false } : edge)),
      {
        id: `${type}-${index}`,
        type,
        source: anchor.id,
        sourceHandle,
        target: openEndId,
        targetHandle: null,
        data: { lengthMeters: 30 },
        selected: true,
      },
    ]);

    setCenter(position.x, position.y, { zoom: getViewport().zoom, duration: 300 });
  }, [nodes, edges, setCenter, getViewport]);

  const selectedNode = nodes.find((node) => node.selected);
  const selectedEdge = edges.find((edge) => edge.selected);
  const selectionLabel = selectedNode
    ? `node ${selectedNode.type} (${selectedNode.id})`
    : selectedEdge
      ? `edge ${selectedEdge.type ?? 'default'} (${selectedEdge.id})`
      : 'none';

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        // onNodeDrag={(_, node) => syncDraggedNode(node, true)}
        // onNodeDragStop={(_, node) => syncDraggedNode(node, false)}
        fitView
      />
      <AddMenu onAddNode={addNode} onAddHose={addHose} />
      <div className="selection-overlay">selected: {selectionLabel}</div>
    </div>
  );
}
