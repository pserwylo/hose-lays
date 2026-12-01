import {useEffect, useState, type ReactNode} from 'react';
import type {Edge, Node} from '@xyflow/react';
import {
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Slider,
  Stack,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {nodePorts} from '../graph/components/nodes/ports.ts';
import {BRANCH_FLOWS, HYDRANT_SUPPLIES, PUMP_MAX_PRESSURE_KPA} from '../graph/constants.ts';
import {useReadings} from '../graph/readings.ts';
import type {BranchData, GatedYData, HydrantData, PumpData} from '../graph/model.ts';

const nodeLabels: Record<string, string> = {
  hydrant: 'Hydrant',
  pump: 'Pump',
  gatedY: 'Gated Y',
  branch: 'Branch',
  coupling: 'Coupling',
  openEnd: 'Open end',
};

const hoseLabels: Record<string, string> = {
  hose64: 'Hose 64mm',
  hose38: 'Hose 38mm',
  hose25: 'Hose 25mm',
};

const hoseSizes = [
  {type: 'hose64', label: '64'},
  {type: 'hose38', label: '38'},
  {type: 'hose25', label: '25'},
];

// Solver readings for the selected node or hose, from the shared context.
const Readings = ({id}: {id: string}) => {
  const {readings} = useReadings();
  const rows = readings[id] ?? [];
  return (
    <Stack spacing={0.5}>
      <Typography variant="overline" color="text.secondary">
        Readings
      </Typography>
      {rows.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          —
        </Typography>
      ) : (
        rows.map((row, index) => (
          <Stack
            key={`${row.label}-${index}`}
            direction="row"
            sx={{justifyContent: 'space-between'}}
          >
            <Typography variant="body2" color="text.secondary">
              {row.label}
            </Typography>
            <Typography variant="body2">{row.value}</Typography>
          </Stack>
        ))
      )}
    </Stack>
  );
};

const SliderRow = ({
  label,
  value,
  min,
  max,
  step,
  unit,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) => (
  <Stack spacing={0.5}>
    <Stack direction="row" sx={{justifyContent: 'space-between'}}>
      <Typography variant="body2">{label}</Typography>
      <Typography variant="body2" color="text.secondary">
        {value} {unit}
      </Typography>
    </Stack>
    <Slider
      size="small"
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      valueLabelDisplay="auto"
      onChange={(_, next) => onChange(next as number)}
    />
  </Stack>
);

type InfoPanelProps = {
  node: Node | undefined;
  edge: Edge | undefined;
  onUpdateNodeData: (id: string, patch: Record<string, unknown>) => void;
  onUpdateEdgeType: (id: string, type: string) => void;
  onDeselect: () => void;
};

export default function InfoPanel({
  node,
  edge,
  onUpdateNodeData,
  onUpdateEdgeType,
  onDeselect,
}: InfoPanelProps) {
  const isDesktop = useMediaQuery('(min-width: 600px)');
  const [expanded, setExpanded] = useState(false);

  const selectionId = node?.id ?? edge?.id;
  useEffect(() => {
    setExpanded(false);
  }, [selectionId]);

  if (!node && !edge) return null;

  const update = (patch: Record<string, unknown>) => {
    if (node) onUpdateNodeData(node.id, patch);
  };

  let controls: ReactNode;
  if (node) {
    switch (node.type) {
      case 'hydrant': {
        const data = node.data as HydrantData;
        controls = (
          <Stack spacing={2}>
            <FormControlLabel
              control={<Switch checked={data.on} onChange={(_, value) => update({on: value})} />}
              label="Hydrant on"
            />
            <Stack spacing={1}>
              <Typography variant="body2">Static pressure</Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                value={data.staticPressureKPa}
                onChange={(_, pressure: number | null) => {
                  if (pressure !== null) update({staticPressureKPa: pressure});
                }}
              >
                {HYDRANT_SUPPLIES.map((supply) => (
                  <ToggleButton key={supply.label} value={supply.pressureKPa}>
                    {supply.label}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Stack>
            <Readings id={selectionId ?? ''} />
          </Stack>
        );
        break;
      }
      case 'pump': {
        const data = node.data as PumpData;
        controls = (
          <Stack spacing={2}>
            <FormControlLabel
              control={<Switch checked={data.on} onChange={(_, value) => update({on: value})} />}
              label="Pump on"
            />
            <SliderRow
              label="Outlet pressure"
              value={data.outletPressureKPa}
              min={0}
              max={PUMP_MAX_PRESSURE_KPA}
              step={50}
              unit="kPa"
              disabled={!data.on}
              onChange={(value) => update({outletPressureKPa: value})}
            />
            <Readings id={selectionId ?? ''} />
          </Stack>
        );
        break;
      }
      case 'branch': {
        const data = node.data as BranchData;
        controls = (
          <Stack spacing={2}>
            <FormControlLabel
              control={<Switch checked={data.open} onChange={(_, value) => update({open: value})} />}
              label="Branch open"
            />
            <Stack spacing={1}>
              <Typography variant="body2">Flow rate</Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                value={data.flowLpm}
                onChange={(_, flow: number | null) => {
                  if (flow !== null) update({flowLpm: flow});
                }}
              >
                {BRANCH_FLOWS.map((flow) => (
                  <ToggleButton key={flow.label} value={flow.flowLpm}>
                    {flow.label}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Stack>
            <Readings id={selectionId ?? ''} />
          </Stack>
        );
        break;
      }
      case 'gatedY': {
        const gates = (node.data as GatedYData).gates ?? {};
        controls = (
          <Stack spacing={2}>
            <Stack spacing={1}>
              {nodePorts.gatedY.outlets.map((port) => (
                <FormControlLabel
                  key={String(port)}
                  control={
                    <Switch
                      checked={gates[String(port)] ?? true}
                      onChange={(_, value) => update({gates: {...gates, [String(port)]: value}})}
                    />
                  }
                  label={`Port ${String(port).replace('outlet-', '')}`}
                />
              ))}
            </Stack>
            <Readings id={selectionId ?? ''} />
          </Stack>
        );
        break;
      }
      default:
        controls = (
          <Typography variant="body2" color="text.secondary">
            No settings for this node.
          </Typography>
        );
    }
  } else {
    controls = (
      <Stack spacing={2}>
        <Stack spacing={1}>
          <Typography variant="body2">Hose size</Typography>
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={edge?.type}
            onChange={(_, type: string | null) => {
              if (type && edge) onUpdateEdgeType(edge.id, type);
            }}
          >
            {hoseSizes.map((size) => (
              <ToggleButton key={size.type} value={size.type}>
                {size.label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>
        <Readings id={selectionId ?? ''} />
      </Stack>
    );
  }

  const title = node
    ? nodeLabels[node.type ?? ''] ?? node.type
    : hoseLabels[edge?.type ?? ''] ?? 'Hose';

  return (
    <Paper
      elevation={3}
      sx={{
        position: 'absolute',
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        pointerEvents: 'auto',
        ...(isDesktop
          ? {left: 12, bottom: 12, width: 320, maxHeight: '70vh', borderRadius: 2}
          : {
              left: 0,
              right: 0,
              bottom: 0,
              borderTopLeftRadius: 12,
              borderTopRightRadius: 12,
              maxHeight: expanded ? '85vh' : '32vh',
              transition: 'max-height 200ms ease',
              pb: 'env(safe-area-inset-bottom)',
            }),
      }}
    >
      <Stack direction="row" spacing={1} sx={{px: 1.5, py: 1, alignItems: 'center'}}>
        <Stack sx={{flex: 1, minWidth: 0}}>
          <Typography variant="subtitle1" noWrap>
            {title}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {node?.id ?? edge?.id}
          </Typography>
        </Stack>
        {!isDesktop && (
          <IconButton
            size="small"
            aria-label={expanded ? 'Collapse panel' : 'Expand panel'}
            onClick={() => setExpanded((current) => !current)}
          >
            <ExpandMoreIcon
              sx={{transform: expanded ? 'none' : 'rotate(180deg)', transition: 'transform 150ms ease'}}
            />
          </IconButton>
        )}
        <IconButton size="small" aria-label="Close panel" onClick={onDeselect}>
          <CloseIcon />
        </IconButton>
      </Stack>
      <Divider />
      <Stack spacing={2} sx={{p: 1.5, overflowY: 'auto', flex: 1, minHeight: 0}}>
        {controls}
      </Stack>
    </Paper>
  );
}
