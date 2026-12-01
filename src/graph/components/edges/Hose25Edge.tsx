import {BaseEdge, EdgeProps, getBezierPath} from "@xyflow/react";
import {hoseFlowDuration} from "./flowAnimation.ts";

const Hose25Edge = ({ id, sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition, data }: EdgeProps) => {

  const [path] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const duration = hoseFlowDuration((data as {flowLpm?: number} | undefined)?.flowLpm ?? 0);

  return (
    <>
      <BaseEdge id={id} className="hose hose-25" path={path} />
      {duration !== null && (
        <path className="hose-flow hose-flow-25" d={path} style={{animationDuration: `${duration}s`}} />
      )}
    </>
  );
}

export default Hose25Edge;