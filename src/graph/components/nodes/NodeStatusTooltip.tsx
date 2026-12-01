import {NodeToolbar, Position} from '@xyflow/react';
import {Paper, Stack, Typography} from '@mui/material';
import {useReadings, type Reading} from '../../readings.ts';
import {useSelectNode} from '../../selection.ts';

type NodeStatusTooltipProps = {
  nodeId: string;
  authored: Reading[];
};

// Read-only status anchored to the right of a node, hidden entirely when
// tooltips are off. Authored state is always shown; solver-derived readings are
// added when the derived toggle is on. Tapping it selects the node (the edit
// surface for these values).
const NodeStatusTooltip = ({nodeId, authored}: NodeStatusTooltipProps) => {
  const {showTooltips, showDerived, readings} = useReadings();
  const selectNode = useSelectNode();
  const rows = showDerived ? [...authored, ...(readings[nodeId] ?? [])] : authored;
  if (!showTooltips || rows.length === 0) return null;

  return (
    <NodeToolbar isVisible position={Position.Right} offset={8}>
      <Paper
        elevation={2}
        onClick={(event) => {
          event.stopPropagation();
          selectNode(nodeId);
        }}
        sx={{px: 1, py: 0.75, cursor: 'pointer'}}
      >
        <Stack spacing={0.25}>
          {rows.map((row, index) => (
            <Stack
              key={`${row.label}-${index}`}
              direction="row"
              spacing={1.5}
              sx={{justifyContent: 'space-between'}}
            >
              <Typography variant="caption" color="text.secondary">
                {row.label}
              </Typography>
              <Typography variant="caption">{row.value}</Typography>
            </Stack>
          ))}
        </Stack>
      </Paper>
    </NodeToolbar>
  );
};

export default NodeStatusTooltip;
