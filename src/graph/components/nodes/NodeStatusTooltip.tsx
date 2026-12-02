import {NodeToolbar, Position, useReactFlow} from '@xyflow/react';
import {Paper, Stack, Typography} from '@mui/material';
import {useReadings, type Reading} from '../../readings.ts';
import {useSelectNode} from '../../selection.ts';

type NodeStatusTooltipProps = {
  nodeId: string;
  authored: Reading[];
};

// Rough rendered size of the tooltip, used before it has been measured. Kept
// generous so the overlap check errs towards flipping away from a neighbour.
const ESTIMATED_TOOLTIP_WIDTH = 160;
const ESTIMATED_TOOLTIP_HEIGHT = 72;
const OFFSET = 8;

type Box = {x: number; y: number; width: number; height: number};

const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

// Read-only status anchored beside a node, hidden entirely when tooltips are
// off. Authored state is always shown; solver-derived readings are added when
// the derived toggle is on. Tapping it selects the node (the edit surface for
// these values).
const NodeStatusTooltip = ({nodeId, authored}: NodeStatusTooltipProps) => {
  const {showTooltips, showDerived, readings} = useReadings();
  const selectNode = useSelectNode();
  const {getNodes} = useReactFlow();
  const rows = showDerived ? [...authored, ...(readings[nodeId] ?? [])] : authored;
  if (!showTooltips || rows.length === 0) return null;

  // Open on the side that avoids the nearest neighbour, so a tooltip never
  // covers the node beside it (e.g. the paired pumps in "Compare the pair").
  const nodes = getNodes();
  const self = nodes.find((node) => node.id === nodeId);
  const position = (() => {
    if (!self) return Position.Right;
    const width = self.measured?.width ?? 0;
    const height = self.measured?.height ?? 0;
    const own: Box = {x: self.position.x, y: self.position.y, width, height};
    const right: Box = {
      x: own.x + own.width + OFFSET,
      y: own.y,
      width: ESTIMATED_TOOLTIP_WIDTH,
      height: ESTIMATED_TOOLTIP_HEIGHT,
    };
    const left: Box = {
      x: own.x - OFFSET - ESTIMATED_TOOLTIP_WIDTH,
      y: own.y,
      width: ESTIMATED_TOOLTIP_WIDTH,
      height: ESTIMATED_TOOLTIP_HEIGHT,
    };
    const others = nodes
      .filter((node) => node.id !== nodeId)
      .map((node) => ({
        x: node.position.x,
        y: node.position.y,
        width: node.measured?.width ?? 0,
        height: node.measured?.height ?? 0,
      }));
    const blockedRight = others.some((box) => overlaps(right, box));
    const blockedLeft = others.some((box) => overlaps(left, box));
    if (blockedRight && !blockedLeft) return Position.Left;
    return Position.Right;
  })();

  return (
    <NodeToolbar isVisible position={position} offset={OFFSET}>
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
