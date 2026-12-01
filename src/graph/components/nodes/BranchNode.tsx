import {Handle, Position} from "@xyflow/react";

const BranchNode = () => {
  return (
    <div className="branch-node">
      Branch
      <Handle type="target" position={Position.Top} />
    </div>
  );
}

export default BranchNode;