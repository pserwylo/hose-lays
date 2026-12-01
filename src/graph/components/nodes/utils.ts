import type {Node} from '@xyflow/react';

export const isFixed = (node: Node) => {
  if (node.type === 'hydrant' || node.type === 'pump') {
    return true;
  }

  return false;
}
