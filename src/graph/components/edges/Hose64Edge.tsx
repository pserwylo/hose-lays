import {BaseEdge, EdgeProps, getBezierPath} from "@xyflow/react";
import {hoseFlowDuration} from "./flowAnimation.ts";

const Hose64Edge = ({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }: EdgeProps) => {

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
      <BaseEdge id={id} className="hose hose-64" path={path} />
      {duration !== null && (
        <path className="hose-flow hose-flow-64" d={path} style={{animationDuration: `${duration}s`}} />
      )}
    </>
  );
}

export default Hose64Edge;
