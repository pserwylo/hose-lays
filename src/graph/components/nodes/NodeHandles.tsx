import type {CSSProperties} from "react";
import {Handle, Position} from "@xyflow/react";
import {nodePorts} from "./ports.ts";

export type HandleGeometry = {
  position: Position;
  style?: CSSProperties;
};

type NodeHandlesProps = {
  type: string;
  inlets?: HandleGeometry[];
  outlets?: HandleGeometry[];
};

// Renders the handles declared for a node type in the port spec, paired by
// order with the geometry the node component declares.
const NodeHandles = ({type, inlets = [], outlets = []}: NodeHandlesProps) => {
  const ports = nodePorts[type];
  if (!ports) return null;

  return (
    <>
      {ports.inlets.map((id, index) => (
        <Handle
          key={id ?? `inlet-${index}`}
          id={id ?? undefined}
          type="target"
          position={inlets[index]?.position ?? Position.Top}
          style={inlets[index]?.style}
        />
      ))}
      {ports.outlets.map((id, index) => (
        <Handle
          key={id ?? `outlet-${index}`}
          id={id ?? undefined}
          type="source"
          position={outlets[index]?.position ?? Position.Bottom}
          style={outlets[index]?.style}
        />
      ))}
    </>
  );
};

export default NodeHandles;
