import {Handle, Position} from "@xyflow/react";

const GatedYNode = () => {
  return (
    <div className="gated-y-node">
      <img src="/hoses/gated-y.png" style={{ width: '40px' }} />
      <Handle id="inlet" type="target" position={Position.Top} />
      <Handle id="outlet-1" type="source" position={Position.Bottom} style={{ left: '5px', bottom: '10px' }} />
      <Handle id="outlet-2" type="source" position={Position.Bottom} style={{ left: '35px', bottom: '10px' }} />
    </div>
  );
}

export default GatedYNode;