import {BaseEdge, EdgeProps, getBezierPath} from "@xyflow/react";

const Hose64Edge = ({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition }: EdgeProps) => {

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
      <BaseEdge id={id} className="hose hose-64" path={path} />
    </>
  );
}

export default Hose64Edge;
