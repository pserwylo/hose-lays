import {NodeProps, Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";
import NodeStatusTooltip from "./NodeStatusTooltip.tsx";
import {nodePorts} from "./ports.ts";
import type {GatedYData} from "../../model.ts";
import {assetUrl} from "../../../assets.ts";

const GatedYNode = ({id, data}: NodeProps) => {
  const gates = (data as GatedYData).gates ?? {};
  return (
    <div className="gated-y-node">
      <img src={assetUrl("gated-y.png")} style={{ width: '40px' }} />
      <NodeHandles
        type="gatedY"
        inlets={[{ position: Position.Top }]}
        outlets={[
          { position: Position.Bottom, style: { left: '5px', bottom: '10px' } },
          { position: Position.Bottom, style: { left: '35px', bottom: '10px' } },
        ]}
      />
      <NodeStatusTooltip
        nodeId={id}
        authored={nodePorts.gatedY.outlets.map((port) => ({
          label: `Port ${String(port).replace('outlet-', '')}`,
          value: (gates[String(port)] ?? true) ? 'Open' : 'Closed',
        }))}
      />
    </div>
  );
}

export default GatedYNode;
