import {Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";

const PumpNode = () => {
  return (
    <div className="pump-node">
      Pump
      <NodeHandles
        type="pump"
        inlets={[1, 2, 3, 4].map((n) => ({ position: Position.Top, style: { left: `${n * 20}%` } }))}
        outlets={[1, 2, 3, 4].map((n) => ({ position: Position.Bottom, style: { left: `${n * 20}%` } }))}
      />
    </div>
  );
}

export default PumpNode;
