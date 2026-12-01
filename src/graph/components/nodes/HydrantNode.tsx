import {Handle, Position} from "@xyflow/react";

const HydrantNode = () => {
  return (
    <div className="hydrant-node">
      <img src="/hoses/standpipe.png" style={{ width: '50px' }} />
      <Handle id="outlet-1" type="source" position={Position.Left} style={{ top: '10px' }} />
      <Handle id="outlet-2" type="source" position={Position.Right}  style={{ top: '10px' }}/>
    </div>
  );
}

export default HydrantNode;