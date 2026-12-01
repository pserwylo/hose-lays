import PumpNode from "./nodes/PumpNode.tsx";
import CouplingNode from "./nodes/CouplingNode.tsx";
import HydrantNode from "./nodes/HydrantNode.tsx";
import OpenEndNode from "./nodes/OpenEndNode.tsx";
import BranchNode from "./nodes/BranchNode.tsx";
import GatedYNode from "./nodes/GatedYNode.tsx";
import Hose64Edge from "./edges/Hose64Edge.tsx";
import Hose38Edge from "./edges/Hose38Edge.tsx";
import Hose25Edge from "./edges/Hose25Edge.tsx";

export const edgeTypes = {
  hose64: Hose64Edge,
  hose38: Hose38Edge,
  hose25: Hose25Edge,
}

export const nodeTypes = {
  hydrant: HydrantNode,
  coupling: CouplingNode,
  openEnd: OpenEndNode,
  gatedY: GatedYNode,
  pump: PumpNode,
  branch: BranchNode,
}
