import {NodeProps, Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";
import NodeStatusTooltip from "./NodeStatusTooltip.tsx";
import type {BranchData} from "../../model.ts";
import {assetUrl} from "../../../assets.ts";

const BranchNode = ({id, data}: NodeProps) => {
  const {open, flowLpm} = data as BranchData;
  return (
    <div className="branch-node">
      <img src={open ? assetUrl("branch-open.png") : assetUrl("branch-closed.png")} style={{ width: '50px' }} />
      <NodeHandles type="branch" inlets={[{ position: Position.Top }]} />
      <NodeStatusTooltip
        nodeId={id}
        authored={[
          {label: 'Branch', value: open ? 'Open' : 'Closed'},
          {label: 'Flow', value: `${flowLpm} L/min`},
        ]}
      />
    </div>
  );
}

export default BranchNode;
