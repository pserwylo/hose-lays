import "./App.css";
import {useState, useCallback, useRef, useMemo, useEffect} from 'react';
import {Background, BackgroundVariant, ReactFlow, addEdge, useReactFlow, OnNodesChange, OnEdgesChange, OnConnect} from '@xyflow/react';
import '@xyflow/react/style.css';
import {edgeTypes, nodeTypes} from "./graph/components";
import {addAppliance, addHose, canAddAppliance, canAddHose} from "./graph/operations.ts";
import type {Graph, GraphUpdate} from "./graph/operations.ts";
import {HOSE_LENGTH_METERS} from "./graph/constants.ts";
import {ReadingsContext, type Readings} from "./graph/readings.ts";
import {SelectionContext} from "./graph/selection.ts";
import {solve, toReadings} from "./graph/solver.ts";
import {hasAutoPump, stepRuntimes, toThrottles, type PumpRuntimes} from "./graph/autoThrottle.ts";
import {ruleOfThumbFor} from "./graph/ruleOfThumb.ts";
import {commit, createHistory, redo, undo} from "./graph/history.ts";
import {defaultExampleId, exampleFromHash, findExample, type Example} from "./graph/examples";
import AddMenu from "./components/AddMenu.tsx";
import HistoryControls from "./components/HistoryControls.tsx";
import DeleteButton from "./components/DeleteButton.tsx";
import ZoomControls from "./components/ZoomControls.tsx";
import ViewToggles from "./components/ViewToggles.tsx";
import MenuDrawer from "./components/MenuDrawer.tsx";
import InfoPanel from "./components/InfoPanel.tsx";
// import { useHoseForceLayout } from "./graph/springLayout.tsx";

const initialExample = exampleFromHash(window.location.hash) ?? findExample(defaultExampleId)!;

type AddOperation = (graph: Graph, type: string, index: number) => GraphUpdate | null;

export default function App() {
  const [history, setHistory] = useState(() => createHistory(initialExample.graph));
  const [showTooltips, setShowTooltips] = useState(true);
  const [showDerived, setShowDerived] = useState(true);
  const [addMenuExpanded, setAddMenuExpanded] = useState(false);
  const nextNodeId = useRef(0);
  const appliedExampleId = useRef(initialExample.id);
  const { setCenter, getViewport, fitView } = useReactFlow();

  const graph = history.present;

  // Structural edits (nodes/edges added or removed) become undo steps; silent
  // edits (dragging, selection) replace the present without touching history.
  const updateGraph = useCallback((update: (snapshot: Graph) => Graph, structural = false) => {
    setHistory((current) => commit(current, update(current.present), structural));
  }, []);

  const handleUndo = useCallback(() => setHistory(undo), []);
  const handleRedo = useCallback(() => setHistory(redo), []);
  const pendingFitView = useRef(false);
  const applyExample = useCallback(
    (example: Example) => {
      appliedExampleId.current = example.id;
      pendingFitView.current = true;
      updateGraph(() => example.graph, true);
      setAddMenuExpanded(example.id === 'empty');
    },
    [updateGraph]
  );

  // Picking an example from the menu writes its id to the fragment so the lay
  // can be linked to. The matching hashchange is ignored because the id is
  // already applied.
  const newHoseLay = useCallback(
    (example: Example) => {
      applyExample(example);
      window.location.hash = example.id;
    },
    [applyExample]
  );

  // Following a deep link (or the browser back/forward buttons) loads whichever
  // example the fragment names; unknown fragments are ignored.
  useEffect(() => {
    const handleHashChange = () => {
      const example = exampleFromHash(window.location.hash);
      if (!example || example.id === appliedExampleId.current) return;
      applyExample(example);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [applyExample]);

  // Replacing the graph swaps in nodes the flow hasn't measured yet, so fit on
  // the next frame when their dimensions are available.
  useEffect(() => {
    if (!pendingFitView.current) return;
    pendingFitView.current = false;
    const frame = requestAnimationFrame(() => fitView({ padding: 0.2, duration: 300 }));
    return () => cancelAnimationFrame(frame);
  }, [graph, fitView]);

  // Drops every selected node and edge, plus any edge left dangling by a
  // removed node, as one undoable edit.
  const deleteSelection = useCallback(() => {
    updateGraph((snapshot) => {
      const removed = new Set(snapshot.nodes.filter((node) => node.selected).map((node) => node.id));
      return {
        nodes: snapshot.nodes.filter((node) => !node.selected),
        edges: snapshot.edges.filter(
          (edge) => !edge.selected && !removed.has(edge.source) && !removed.has(edge.target)
        ),
      };
    }, true);
  }, [updateGraph]);

  // Live pump control state, moved by the auto loop below. Empty means every
  // pump is on its authored setting, which is the manual case.
  const [runtimes, setRuntimes] = useState<PumpRuntimes>({});
  const runtimesRef = useRef<PumpRuntimes>({});

  const solution = useMemo(() => solve(graph, toThrottles(runtimes)), [graph, runtimes]);
  const readings = useMemo<Readings>(() => toReadings(graph, solution), [graph, solution]);
  const readingsValue = useMemo(() => ({showTooltips, showDerived, readings}), [showTooltips, showDerived, readings]);

  // Auto pumps drive their throttle toward the operator's target over time. The
  // loop re-solves each frame and stops once every auto pump has settled, then
  // re-arms whenever the graph changes (a branch opened, a mode switched).
  useEffect(() => {
    if (!hasAutoPump(graph)) {
      runtimesRef.current = {};
      setRuntimes({});
      return;
    }

    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const dtSeconds = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      const result = stepRuntimes(graph, runtimesRef.current, dtSeconds);
      runtimesRef.current = result.runtimes;
      setRuntimes(result.runtimes);
      if (result.moving) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [graph]);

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
    const structural = changes.getByType('remove').length > 0 || changes.getNewElements().length > 0;
    updateGraph((snapshot) => ({ ...snapshot, nodes: changes.applyTo(snapshot.nodes) }), structural);
  }, [updateGraph]);
  const onEdgesChange = useCallback<OnEdgesChange>((changes) => {
    const structural = changes.getByType('remove').length > 0 || changes.getNewElements().length > 0;
    updateGraph((snapshot) => ({ ...snapshot, edges: changes.applyTo(snapshot.edges) }), structural);
  }, [updateGraph]);
  const onConnect = useCallback<OnConnect>((params) => {
    updateGraph((snapshot) => ({
      ...snapshot,
      edges: addEdge(
        {...params, type: 'hose64', data: {lengthMeters: HOSE_LENGTH_METERS}},
        snapshot.edges
      ),
    }), true);
  }, [updateGraph]);

  const applyAdd = useCallback((operation: AddOperation, type: string) => {
    const index = nextNodeId.current;
    const result = operation(graph, type, index);
    if (!result) return;

    nextNodeId.current++;
    updateGraph(() => result.graph, true);
    if (result.focus) {
      setCenter(result.focus.x, result.focus.y, { zoom: getViewport().zoom, duration: 300 });
    }
  }, [graph, setCenter, getViewport, updateGraph]);

  const handleAddNode = useCallback((type: string) => applyAdd(addAppliance, type), [applyAdd]);
  const handleAddHose = useCallback((type: string) => applyAdd(addHose, type), [applyAdd]);

  // Which add buttons make sense for the current selection, so the menu can grey
  // out adds that the operations would refuse.
  const canAdd = useMemo(
    () => ({
      node: (type: string) => canAddAppliance(graph, type),
      hose: () => canAddHose(graph),
    }),
    [graph]
  );

  const updateNodeData = useCallback((id: string, patch: Record<string, unknown>) => {
    updateGraph((snapshot) => ({
      ...snapshot,
      nodes: snapshot.nodes.map((node) =>
        node.id === id ? {...node, data: {...node.data, ...patch}} : node
      ),
    }));
  }, [updateGraph]);

  const updateEdgeType = useCallback((id: string, type: string) => {
    updateGraph((snapshot) => ({
      ...snapshot,
      edges: snapshot.edges.map((edge) => (edge.id === id ? {...edge, type} : edge)),
    }));
  }, [updateGraph]);

  const deselectAll = useCallback(() => {
    updateGraph((snapshot) => ({
      nodes: snapshot.nodes.map((node) => (node.selected ? {...node, selected: false} : node)),
      edges: snapshot.edges.map((edge) => (edge.selected ? {...edge, selected: false} : edge)),
    }));
  }, [updateGraph]);

  const selectNode = useCallback((id: string) => {
    updateGraph((snapshot) => ({
      nodes: snapshot.nodes.map((node) => ({...node, selected: node.id === id})),
      edges: snapshot.edges.map((edge) => (edge.selected ? {...edge, selected: false} : edge)),
    }));
  }, [updateGraph]);

  const selectedNode = graph.nodes.find((node) => node.selected);
  const selectedEdge = graph.edges.find((edge) => edge.selected);

  // The back-of-the-envelope figure beside the solver's, for the selection.
  const ruleOfThumb = useMemo(
    () => ruleOfThumbFor(graph, solution, {edge: selectedEdge, node: selectedNode}),
    [graph, solution, selectedEdge, selectedNode]
  );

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
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1}
            color="#d5d9e0"
            bgColor="#f6f7f9"
          />
        </ReactFlow>
        </SelectionContext.Provider>
        <div className="top-toolbar">
          <HistoryControls
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={history.past.length > 0}
            canRedo={history.future.length > 0}
          />
          <DeleteButton
            onDelete={deleteSelection}
            canDelete={graph.nodes.some((node) => node.selected) || graph.edges.some((edge) => edge.selected)}
          />
          <AddMenu
            onAddNode={handleAddNode}
            onAddHose={handleAddHose}
            canAddNode={canAdd.node}
            canAddHose={canAdd.hose}
            expanded={addMenuExpanded}
            onExpandedChange={setAddMenuExpanded}
          />
        </div>
        <MenuDrawer
          onNewHoseLay={newHoseLay}
          canNewHoseLay={graph.nodes.length > 0 || graph.edges.length > 0}
          showDerived={showDerived}
          onToggleDerived={setShowDerived}
        />
        <div className={selectedNode || selectedEdge ? 'zoom-controls zoom-controls--raised' : 'zoom-controls'}>
          <ViewToggles
            showTooltips={showTooltips}
            onToggleTooltips={setShowTooltips}
          />
          <ZoomControls />
        </div>
        <InfoPanel
          node={selectedNode}
          edge={selectedEdge}
          ruleOfThumb={ruleOfThumb}
          onUpdateNodeData={updateNodeData}
          onUpdateEdgeType={updateEdgeType}
          onDeselect={deselectAll}
        />
      </ReadingsContext.Provider>
    </div>
  );
}
