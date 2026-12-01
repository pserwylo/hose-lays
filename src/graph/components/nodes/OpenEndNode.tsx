import {Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";

const OpenEndNode = () => {
  return (
    <div className="open-end-node">
      <img src="/hoses/coupling-64-64.png" style={{ width: '18px' }} />
      <NodeHandles
        type="openEnd"
        inlets={[{ position: Position.Top, style: { top: '4px' } }]}
        outlets={[{ position: Position.Bottom, style: { bottom: '2px' } }]}
      />
    </div>
  );
}

export default OpenEndNode;
