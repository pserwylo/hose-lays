import {Handle, Position} from "@xyflow/react";

const PumpNode = () => {
  return (
    <div className="pump-node">
      Pump
      <Handle id="inlet-1" type="target" position={Position.Top} style={{ left: '20%' }} />
      <Handle id="inlet-2" type="target" position={Position.Top} style={{ left: '40%' }} />
      <Handle id="inlet-3" type="target" position={Position.Top} style={{ left: '60%' }} />
      <Handle id="inlet-4" type="target" position={Position.Top} style={{ left: '80%' }} />

      <Handle id="outlet-1" type="source" position={Position.Bottom} style={{ left: '20%' }} />
      <Handle id="outlet-2" type="source" position={Position.Bottom} style={{ left: '40%' }} />
      <Handle id="outlet-3" type="source" position={Position.Bottom} style={{ left: '60%' }} />
      <Handle id="outlet-4" type="source" position={Position.Bottom} style={{ left: '80%' }} />
    </div>
  );
}

export default PumpNode;