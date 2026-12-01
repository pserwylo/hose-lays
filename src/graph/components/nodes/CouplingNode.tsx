import {Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";

const CouplingNode = () => {
  return (
    <div className="coupling-node">
      <img src="/hoses/coupling-64-64.png" style={{ width: '18px' }} />
      <NodeHandles
        type="coupling"
        inlets={[{ position: Position.Top, style: { top: '4px' } }]}
        outlets={[{ position: Position.Bottom, style: { bottom: '2px' } }]}
      />
    </div>
  );
}

export default CouplingNode;
