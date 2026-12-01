import "./App.css";
import {useState, useCallback, useRef, useMemo} from 'react';
import {ReactFlow, addEdge, useReactFlow, OnNodesChange, OnEdgesChange, OnConnect} from '@xyflow/react';
import '@xyflow/react/style.css';
import {FormControlLabel, Switch} from '@mui/material';
import {edgeTypes, nodeTypes} from "./graph/components";
import {addAppliance, addHose} from "./graph/operations.ts";
import type {Graph, GraphUpdate} from "./graph/operations.ts";
import {HOSE_LENGTH_METERS} from "./graph/constants.ts";
import {ReadingsContext, type Readings} from "./graph/readings.ts";
import {SelectionContext} from "./graph/selection.ts";
import {solve, toReadings} from "./graph/solver.ts";
import emptyExample from "./graph/examples/emptyExample.tsx";
import AddMenu from "./components/AddMenu.tsx";
import InfoPanel from "./components/InfoPanel.tsx";
// import { useHoseForceLayout } from "./graph/springLayout.tsx";

const { nodes: initialNodes, edges: initialEdges } = emptyExample;

type AddOperation = (graph: Graph, type: string, index: number) => GraphUpdate | null;

export default function App() {
  const [graph, setGraph] = useState<Graph>({ nodes: initialNodes, edges: initialEdges });
  const [showDerived, setShowDerived] = useState(false);
  const nextNodeId = useRef(0);
  const { setCenter, getViewport } = useReactFlow();

  const solution = useMemo(() => solve(graph), [graph]);
  const readings = useMemo<Readings>(() => toReadings(graph, solution), [graph, solution]);
  const readingsValue = useMemo(() => ({showDerived, readings}), [showDerived, readings]);

  // Flow drives the hose animation and the inlet/outlet pressures drive its
  // gradient, so pass the solved values to the edge components without writing
  // them back into the authored graph.
  const displayEdges = useMemo(
    () => graph.edges.map((edge) => {
      const solved = solution.edges[edge.id];
      const fromKPa = solution.nodes[edge.source]?.outputKPa;
      const toKPa = fromKPa === undefined ? undefined : Math.max(0, fromKPa - (solved?.lossKPa ?? 0));
      return {
        ...edge,
        data: {...edge.data, flowLpm: solved?.flowLpm ?? 0, fromKPa, toKPa},
      };
    }),
    [graph.edges, solution]
  );

  // const { syncDraggedNode } = useHoseForceLayout(graph.nodes, graph.edges, setGraph, true);

  const onNodesChange = useCallback<OnNodesChange>((changes) => {
    setGraph((snapshot) => ({ ...snapshot, nodes: changes.applyTo(snapshot.nodes) }));
  }, []);
  const onEdgesChange = useCallback<OnEdgesChange>((changes) => {
    setGraph((snapshot) => ({ ...snapshot, edges: changes.applyTo(snapshot.edges) }));
  }, []);
  const onConnect = useCallback<OnConnect>((params) => {
    setGraph((snapshot) => ({
      ...snapshot,
      edges: addEdge(
        {...params, type: 'hose64', data: {lengthMeters: HOSE_LENGTH_METERS}},
        snapshot.edges
      ),
    }));
  }, []);

  const applyAdd = useCallback((operation: AddOperation, type: string) => {
    const index = nextNodeId.current;
    const result = operation(graph, type, index);
    if (!result) return;

    nextNodeId.current++;
    setGraph(result.graph);
    if (result.focus) {
      setCenter(result.focus.x, result.focus.y, { zoom: getViewport().zoom, duration: 300 });
    }
  }, [graph, setCenter, getViewport]);

  const handleAddNode = useCallback((type: string) => applyAdd(addAppliance, type), [applyAdd]);
  const handleAddHose = useCallback((type: string) => applyAdd(addHose, type), [applyAdd]);

  const updateNodeData = useCallback((id: string, patch: Record<string, unknown>) => {
    setGraph((snapshot) => ({
      ...snapshot,
      nodes: snapshot.nodes.map((node) =>
        node.id === id ? {...node, data: {...node.data, ...patch}} : node
      ),
    }));
  }, []);

  const updateEdgeType = useCallback((id: string, type: string) => {
    setGraph((snapshot) => ({
      ...snapshot,
      edges: snapshot.edges.map((edge) => (edge.id === id ? {...edge, type} : edge)),
    }));
  }, []);

  const deselectAll = useCallback(() => {
    setGraph((snapshot) => ({
      nodes: snapshot.nodes.map((node) => (node.selected ? {...node, selected: false} : node)),
      edges: snapshot.edges.map((edge) => (edge.selected ? {...edge, selected: false} : edge)),
    }));
  }, []);

  const selectNode = useCallback((id: string) => {
    setGraph((snapshot) => ({
      nodes: snapshot.nodes.map((node) => ({...node, selected: node.id === id})),
      edges: snapshot.edges.map((edge) => (edge.selected ? {...edge, selected: false} : edge)),
    }));
  }, []);

  const selectedNode = graph.nodes.find((node) => node.selected);
  const selectedEdge = graph.edges.find((edge) => edge.selected);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <ReadingsContext.Provider value={readingsValue}>
        <SelectionContext.Provider value={selectNode}>
          <ReactFlow
          nodes={graph.nodes}
          edges={displayEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          // onNodeDrag={(_, node) => syncDraggedNode(node, true)}
          // onNodeDragStop={(_, node) => syncDraggedNode(node, false)}
          forceColorMode="light"
          fitView
        />
        </SelectionContext.Provider>
        <AddMenu onAddNode={handleAddNode} onAddHose={handleAddHose} />
        <InfoPanel
          node={selectedNode}
          edge={selectedEdge}
          onUpdateNodeData={updateNodeData}
          onUpdateEdgeType={updateEdgeType}
          onDeselect={deselectAll}
        />
        <div style={{position: 'absolute', top: 12, left: 12, zIndex: 10}}>
          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={showDerived}
                onChange={(_, value) => setShowDerived(value)}
              />
            }
            label="Show readings"
          />
        </div>
      </ReadingsContext.Provider>
    </div>
  );
}
