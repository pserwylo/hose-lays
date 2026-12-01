import {Handle, Position} from "@xyflow/react";

const OpenEndNode = () => {
  return (
    <div className="open-end-node">
      <img src="/hoses/coupling-64-64.png" style={{ width: '18px' }} />
      <Handle type="target" position={Position.Top} style={{ top: '4px' }} />
      <Handle type="source" position={Position.Bottom} style={{ bottom: '2px' }} />
    </div>
  );
}

export default OpenEndNode;
