import type {CSSProperties} from "react";
import {BaseEdge, EdgeProps, getBezierPath} from "@xyflow/react";
import {hoseFlowDuration} from "./flowAnimation.ts";
import {pressureColor, pressureRange} from "./pressureColor.ts";
import {useReadings} from "../../readings.ts";

const Hose25Edge = ({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }: EdgeProps) => {

  const [path] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const duration = hoseFlowDuration((data as {flowLpm?: number} | undefined)?.flowLpm ?? 0);
  const {showDerived} = useReadings();
  const pressure = showDerived ? pressureRange(data) : null;
  const gradientId = `hose-pressure-${id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;

  // Setting the public xyflow stroke variable (rather than an inline `stroke`)
  // keeps the CSS selection highlight able to override the gradient.
  const style = pressure
    ? ({'--xy-edge-stroke': `url(#${gradientId})`} as CSSProperties)
    : undefined;

  return (
    <>
      {pressure && (
        <defs>
          <linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1={sourceX}
            y1={sourceY}
            x2={targetX}
            y2={targetY}
          >
            <stop offset="0%" stopColor={pressureColor(pressure.from)} />
            <stop offset="100%" stopColor={pressureColor(pressure.to)} />
          </linearGradient>
        </defs>
      )}
      <BaseEdge id={id} className="hose hose-25" path={path} style={style} />
      {duration !== null && (
        <path className="hose-flow hose-flow-25" d={path} style={{animationDuration: `${duration}s`}} />
      )}
    </>
  );
}

export default Hose25Edge;
