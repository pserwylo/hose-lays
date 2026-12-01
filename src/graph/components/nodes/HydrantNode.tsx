import {NodeProps, Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";
import NodeStatusTooltip from "./NodeStatusTooltip.tsx";
import type {HydrantData} from "../../model.ts";
import {assetUrl} from "../../../assets.ts";

const HydrantNode = ({id, data}: NodeProps) => {
  const {on, staticPressureKPa} = data as HydrantData;
  return (
    <div className="hydrant-node">
      <img src={assetUrl("standpipe.png")} style={{ width: '50px' }} />
      <NodeHandles
        type="hydrant"
        outlets={[
          { position: Position.Left, style: { top: '10px' } },
          { position: Position.Right, style: { top: '10px' } },
        ]}
      />
      <NodeStatusTooltip
        nodeId={id}
        authored={[
          {label: 'Supply', value: on ? 'On' : 'Off'},
          {label: 'Static', value: `${staticPressureKPa} kPa`},
        ]}
      />
    </div>
  );
}

export default HydrantNode;
