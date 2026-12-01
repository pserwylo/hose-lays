import {BaseEdge, EdgeProps, getBezierPath} from "@xyflow/react";

const Hose25Edge = ({ id, sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition }: EdgeProps) => {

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
      <BaseEdge id={id} className="hose hose-25" path={path} />
    </>
  );
}

export default Hose25Edge;