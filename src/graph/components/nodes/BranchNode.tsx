import {Position} from "@xyflow/react";
import NodeHandles from "./NodeHandles.tsx";

const BranchNode = () => {
  return (
    <div className="branch-node">
      Branch
      <NodeHandles type="branch" inlets={[{ position: Position.Top }]} />
    </div>
  );
}

export default BranchNode;
