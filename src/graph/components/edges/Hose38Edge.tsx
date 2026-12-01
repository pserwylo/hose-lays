import {BaseEdge, EdgeProps, getBezierPath} from "@xyflow/react";

const Hose38Edge = ({ id, sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition }: EdgeProps) => {

  const [path] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge id={id} className="hose hose-38" path={path} />
    </>
  );
}

export default Hose38Edge;