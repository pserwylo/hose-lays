import {Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";

const HydrantNode = () => {
  return (
    <div className="hydrant-node">
      <img src="/hoses/standpipe.png" style={{ width: '50px' }} />
      <NodeHandles
        type="hydrant"
        outlets={[
          { position: Position.Left, style: { top: '10px' } },
          { position: Position.Right, style: { top: '10px' } },
        ]}
      />
    </div>
  );
}

export default HydrantNode;
