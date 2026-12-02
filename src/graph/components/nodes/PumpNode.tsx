import {NodeProps, Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";
import NodeStatusTooltip from "./NodeStatusTooltip.tsx";
import {nodePorts} from "./ports.ts";
import type {PumpData} from "../../model.ts";
import {assetUrl} from "../../../assets.ts";

const PumpNode = ({id, data}: NodeProps) => {
  const {on, mode = 'manual', outletPressureKPa, gates = {}} = data as PumpData;
  return (
    <div className="pump-node">
      <img src={assetUrl("pumper.png")} style={{ width: '120px' }} />
      <NodeHandles
        type="pump"
        inlets={[1, 2, 3, 4].map((n) => ({ position: Position.Top, style: { left: `${n * 20}%` } }))}
        outlets={[1, 2, 3, 4].map((n) => ({ position: Position.Bottom, style: { left: `${n * 20}%` } }))}
      />
      <NodeStatusTooltip
        nodeId={id}
        authored={[
          {label: 'Pump', value: on ? 'On' : 'Off'},
          {label: 'Mode', value: mode === 'auto' ? 'Auto' : 'Manual'},
          {label: mode === 'auto' ? 'Target' : 'Throttle', value: `${outletPressureKPa} kPa`},
          ...nodePorts.pump.outlets.map((port) => ({
            label: `Outlet ${String(port).replace('outlet-', '')}`,
            value: (gates[String(port)] ?? true) ? 'Open' : 'Closed',
          })),
        ]}
      />
    </div>
  );
}

export default PumpNode;
