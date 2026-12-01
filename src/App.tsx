import "./App.css";
import {useState, useCallback} from 'react';
import {ReactFlow, addEdge, OnNodesChange, OnEdgesChange, OnConnect} from '@xyflow/react';
import '@xyflow/react/style.css';
import {edgeTypes, nodeTypes} from "./graph/components";
import basicExample from "./graph/examples/basicExample.tsx";
import { useHoseForceLayout } from "./graph/springLayout.tsx";

const { nodes: initialNodes, edges: initialEdges } = basicExample;

export default function App() {
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);

  const { syncDraggedNode } = useHoseForceLayout(nodes, edges, setNodes, true);

  const onNodesChange = useCallback<OnNodesChange>((changes) => setNodes((nodesSnapshot) => changes.applyTo(nodesSnapshot)), []);
  const onEdgesChange = useCallback<OnEdgesChange>((changes) => setEdges((edgesSnapshot) => changes.applyTo(edgesSnapshot)), []);
  const onConnect = useCallback<OnConnect>((params) => setEdges((edgesSnapshot) => addEdge(params, edgesSnapshot)), []);

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDrag={(_, node) => syncDraggedNode(node, true)}
        onNodeDragStop={(_, node) => syncDraggedNode(node, false)}
        fitView
      />
    </div>
  );
}
