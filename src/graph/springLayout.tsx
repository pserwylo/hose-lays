import {Edge, Node} from "@xyflow/react";
import {useCallback, useEffect, useRef} from "react";
import {isFixed} from "./components/nodes/utils.ts";
import {HOSE_LENGTH_METERS, PIXELS_PER_METER} from "./constants.ts";
import * as d3 from "d3";

type NodeDTO = {
  id: string,
  x: number,
  y: number,
  fx: number | null,
  fy: number | null,
  vy: number | undefined,
}

type LinkDTO = {
  id: string,
  source: NodeDTO | undefined,
  target: NodeDTO | undefined,
  lengthMeters: number,
};

// 1. Custom Tether Force: Allows slack (< 30m), prevents stretching (> 30m)
const forceHoseTether = (links: any[], iterations = 3) => {
  return () => {
    for (let k = 0; k < iterations; k++) {
      for (const link of links) {
        const source = link.source;
        const target = link.target;
        if (!source || !target) continue;

        const maxDist = link.lengthMeters * PIXELS_PER_METER;
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.hypot(dx, dy);

        // Only pull when stretched beyond 30m; allow slack when closer
        if (dist > maxDist && dist > 0) {
          const excess = (dist - maxDist) / dist;
          const pullX = dx * excess * 0.5;
          const pullY = dy * excess * 0.5;

          const sourceFixed = source.fx != null;
          const targetFixed = target.fx != null;

          // If one end is fixed (e.g., Standpipe), pull the movable end 100%
          if (!sourceFixed && !targetFixed) {
            source.x += pullX;
            source.y += pullY;
            target.x -= pullX;
            target.y -= pullY;
          } else if (sourceFixed && !targetFixed) {
            target.x -= pullX * 2;
            target.y -= pullY * 2;
          } else if (!sourceFixed && targetFixed) {
            source.x += pullX * 2;
            source.y += pullY * 2;
          }
        }
      }
    }
  };
}

// 2. Top-to-Bottom Flow Force (only nudges unpinned nodes)
const forceDirectionalFlow = (links: LinkDTO[], strength = 2.0) => {
  return (alpha: number) => {
    for (const link of links) {
      if (link.source && link.target) {
        const push = alpha * strength;
        if (link.source.fy == null && link.source.vy !== undefined) link.source.vy -= push;
        if (link.target.fy == null && link.target.vy !== undefined) link.target.vy += push;
      }
    }
  };
}

export function useHoseForceLayout(
  nodes: Node[],
  edges: Edge[],
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>,
  isSimulating: boolean
) {
  const simulationRef = useRef<d3.Simulation<any, any> | null>(null);
  const simNodesRef = useRef<any[]>([]);

  // Resolve links manually since we replaced d3.forceLink with forceHoseTether
  useEffect(() => {
    if (!isSimulating || nodes.length === 0) return;

    const simNodes: NodeDTO[] = nodes.map((n) => ({
      id: n.id,
      x: n.position.x,
      y: n.position.y,
      fx: isFixed(n) ? n.position.x : null,
      fy: isFixed(n) ? n.position.y : null,
      vy: undefined,
    }));
    simNodesRef.current = simNodes;

    const nodeById = new Map(simNodes.map((n) => [n.id, n]));
    const simLinks: LinkDTO[] = edges
      .map((e) => ({
        id: e.id,
        source: nodeById.get(e.source),
        target: nodeById.get(e.target),
        lengthMeters: (e.data?.lengthMeters as number) ?? HOSE_LENGTH_METERS,
      }))
      .filter((l) => l.source && l.target);

    const simulation = d3
      .forceSimulation(simNodes)
      .force('tether', forceHoseTether(simLinks, 4))
      .force('directionalFlow', forceDirectionalFlow(simLinks, 2.0))
      .force('charge', d3.forceManyBody().strength(-180))
      .force('collide', d3.forceCollide().radius(45))
      .alpha(0.8)
      .alphaDecay(0.04);

    simulation.on('tick', () => {
      const posMap = new Map(simNodes.map((n) => [n.id, { x: n.x, y: n.y }]));

      setNodes((currNodes) =>
        currNodes.map((node) => {
          // Never overwrite fixed nodes or actively dragged nodes
          if (isFixed(node) || node.dragging) return node;
          const nextPos = posMap.get(node.id);
          if (!nextPos) return node;

          return {
            ...node,
            position: { x: nextPos.x, y: nextPos.y },
          };
        })
      );
    });

    simulationRef.current = simulation;
    return () => {
      simulation.stop();
    };
  }, [nodes.length, edges.length, isSimulating, setNodes]);

  // Handles dragging both mobile nodes AND repositioning fixed/parked equipment
  const syncDraggedNode = useCallback((node: Node, isDragging: boolean) => {
    const simNode = simNodesRef.current.find((n) => n.id === node.id);
    const sim = simulationRef.current;
    if (!simNode || !sim) return;

    if (isDragging || isFixed(node)) {
      simNode.fx = node.position.x;
      simNode.fy = node.position.y;
    } else {
      simNode.fx = null;
      simNode.fy = null;
    }

    sim.alphaTarget(isDragging ? 0.3 : 0).restart();
  }, []);

  // Toggle 'fixed' state on the fly (e.g., "Park Pump" button)
  const setNodeFixed = useCallback(
    (nodeId: string, fixed: boolean) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, fixed } } : n
        )
      );

      const simNode = simNodesRef.current.find((n) => n.id === nodeId);
      const sim = simulationRef.current;
      if (simNode && sim) {
        simNode.fx = fixed ? simNode.x : null;
        simNode.fy = fixed ? simNode.y : null;
        sim.alpha(0.4).restart();
      }
    },
    [setNodes]
  );

  return { syncDraggedNode, setNodeFixed };
}
