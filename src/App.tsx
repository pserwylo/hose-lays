import "./App.css";
import {useState, useCallback, useRef} from 'react';
import {ReactFlow, addEdge, useReactFlow, OnNodesChange, OnEdgesChange, OnConnect} from '@xyflow/react';
import '@xyflow/react/style.css';
import {edgeTypes, nodeTypes} from "./graph/components";
import {addAppliance, addHose} from "./graph/operations.ts";
import type {Graph} from "./graph/operations.ts";
import emptyExample from "./graph/examples/emptyExample.tsx";
import AddMenu from "./components/AddMenu.tsx";
// import { useHoseForceLayout } from "./graph/springLayout.tsx";

const { nodes: initialNodes, edges: initialEdges } = emptyExample;

export default function App() {
  const [graph, setGraph] = useState<Graph>({ nodes: initialNodes, edges: initialEdges });
  const nextNodeId = useRef(0);
  const { setCenter, getViewport } = useReactFlow();

  // const { syncDraggedNode } = useHoseForceLayout(graph.nodes, graph.edges, setGraph, true);

  const onNodesChange = useCallback<OnNodesChange>((changes) => {
    setGraph((snapshot) => ({ ...snapshot, nodes: changes.applyTo(snapshot.nodes) }));
  }, []);
  const onEdgesChange = useCallback<OnEdgesChange>((changes) => {
    setGraph((snapshot) => ({ ...snapshot, edges: changes.applyTo(snapshot.edges) }));
  }, []);
  const onConnect = useCallback<OnConnect>((params) => {
    setGraph((snapshot) => ({ ...snapshot, edges: addEdge(params, snapshot.edges) }));
  }, []);

  const handleAddNode = useCallback((type: string) => {
    const index = nextNodeId.current++;
    setGraph((snapshot) => addAppliance(snapshot, type, index));
  }, []);

  const handleAddHose = useCallback((type: string) => {
    const index = nextNodeId.current;
    const { graph: nextGraph, focus } = addHose(graph, type, index);
    if (!focus) return;

    nextNodeId.current++;
    setGraph(nextGraph);
    setCenter(focus.x, focus.y, { zoom: getViewport().zoom, duration: 300 });
  }, [graph, setCenter, getViewport]);

  const selectedNode = graph.nodes.find((node) => node.selected);
  const selectedEdge = graph.edges.find((edge) => edge.selected);
  const selectionLabel = selectedNode
    ? `node ${selectedNode.type} (${selectedNode.id})`
    : selectedEdge
      ? `edge ${selectedEdge.type ?? 'default'} (${selectedEdge.id})`
      : 'none';

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <ReactFlow
        nodes={graph.nodes}
        edges={graph.edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        // onNodeDrag={(_, node) => syncDraggedNode(node, true)}
        // onNodeDragStop={(_, node) => syncDraggedNode(node, false)}
        fitView
      />
      <AddMenu onAddNode={handleAddNode} onAddHose={handleAddHose} />
      <div className="selection-overlay">selected: {selectionLabel}</div>
    </div>
  );
}
