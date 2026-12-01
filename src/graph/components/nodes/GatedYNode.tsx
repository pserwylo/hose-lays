import {Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";

const GatedYNode = () => {
  return (
    <div className="gated-y-node">
      <img src="/hoses/gated-y.png" style={{ width: '40px' }} />
      <NodeHandles
        type="gatedY"
        inlets={[{ position: Position.Top }]}
        outlets={[
          { position: Position.Bottom, style: { left: '5px', bottom: '10px' } },
          { position: Position.Bottom, style: { left: '35px', bottom: '10px' } },
        ]}
      />
    </div>
  );
}

export default GatedYNode;
