import {useEffect, useState, type ReactNode} from 'react';
import type {Edge, Node} from '@xyflow/react';
import {
  Chip,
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
import type {BranchData, GatedYData, HydrantData, PumpData} from '../graph/model.ts';
import type {RuleOfThumb} from '../graph/ruleOfThumb.ts';
import {useReadings} from '../graph/readings.ts';

const nodeLabels: Record<string, string> = {
  hydrant: 'Hydrant',
  pump: 'Pumper',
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

// The default selected ToggleButton is a faint translucent grey that is hard to
// read at a glance; fill it with the primary colour so the active choice is obvious.
const toggleGroupSx = {
  '& .MuiToggleButton-root.Mui-selected': {
    bgcolor: 'primary.main',
    color: 'primary.contrastText',
    '&:hover': {bgcolor: 'primary.dark'},
  },
} as const;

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

// The mental arithmetic a firefighter does, beside what the solver produced, so
// the gap is visible: the rule is usually conservative, but past the top bracket
// it can undersell the real loss.
const RuleOfThumbBlock = ({rule}: {rule: RuleOfThumb}) => {
  const verdict = {
    conservative: {label: 'Conservative', color: 'success' as const},
    accurate: {label: 'About right', color: 'default' as const},
    optimistic: {label: 'Optimistic', color: 'warning' as const},
  }[rule.comparison];

  return (
    <Stack spacing={1} sx={{pt: 1, borderTop: 1, borderColor: 'divider'}}>
      <Stack direction="row" spacing={1} sx={{alignItems: 'center', justifyContent: 'space-between'}}>
        <Typography variant="body2">Friction loss</Typography>
        <Chip size="small" color={verdict.color} label={verdict.label} />
      </Stack>
      <Stack spacing={0.25}>
        {rule.bands.map((band) => (
          <Stack
            key={band.sizeLabel}
            direction="row"
            spacing={1.5}
            sx={{justifyContent: 'space-between'}}
          >
            <Typography variant="caption" color="text.secondary">
              {band.sizeLabel}: {band.lengths} × {band.perLengthKPa} kPa
            </Typography>
            <Typography variant="caption">{band.totalKPa} kPa</Typography>
          </Stack>
        ))}
        <Stack direction="row" spacing={1.5} sx={{justifyContent: 'space-between'}}>
          <Typography variant="caption" color="text.secondary">
            Rule of thumb
          </Typography>
          <Typography variant="caption">{rule.totalKPa} kPa</Typography>
        </Stack>
        <Stack direction="row" spacing={1.5} sx={{justifyContent: 'space-between'}}>
          <Typography variant="caption" color="text.secondary">
            Actual loss
          </Typography>
          <Typography variant="caption">{rule.actualKPa} kPa</Typography>
        </Stack>
      </Stack>
    </Stack>
  );
};

type InfoPanelProps = {
  node: Node | undefined;
  edge: Edge | undefined;
  ruleOfThumb: RuleOfThumb | null;
  onUpdateNodeData: (id: string, patch: Record<string, unknown>) => void;
  onUpdateEdgeType: (id: string, type: string) => void;
  onDeselect: () => void;
};

export default function InfoPanel({
  node,
  edge,
  ruleOfThumb,
  onUpdateNodeData,
  onUpdateEdgeType,
  onDeselect,
}: InfoPanelProps) {
  const isDesktop = useMediaQuery('(min-width: 600px)');
  const [expanded, setExpanded] = useState(false);
  const {showDerived} = useReadings();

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
                sx={toggleGroupSx}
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
          </Stack>
        );
        break;
      }
      case 'pump': {
        const data = node.data as PumpData;
        const gates = data.gates ?? {};
        const isAuto = data.mode === 'auto';
        const openOutlets = nodePorts.pump.outlets
          .map(String)
          .filter((port) => gates[port] ?? true);
        controls = (
          <Stack spacing={2}>
            <FormControlLabel
              control={<Switch checked={data.on} onChange={(_, value) => update({on: value})} />}
              label="Pump on"
            />
            <Stack spacing={1}>
              <Typography variant="body2">Mode</Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                sx={toggleGroupSx}
                value={data.mode ?? 'manual'}
                onChange={(_, mode: string | null) => {
                  if (mode !== null) update({mode});
                }}
              >
                <ToggleButton value="manual">Manual</ToggleButton>
                <ToggleButton value="auto">Auto</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
            <Stack spacing={0.5}>
              <SliderRow
                label={isAuto ? 'Target pressure' : 'Throttle'}
                value={data.outletPressureKPa}
                min={0}
                max={PUMP_MAX_PRESSURE_KPA}
                step={50}
                unit="kPa"
                disabled={!data.on}
                onChange={(value) => update({outletPressureKPa: value})}
              />
              <Typography variant="caption" color="text.secondary">
                {isAuto
                  ? 'The pump drives the throttle to hold this discharge.'
                  : 'Shutoff pressure; discharge sags as flow rises until you adjust it.'}
              </Typography>
            </Stack>
            <Stack spacing={1}>
              <Typography variant="body2">Outlets</Typography>
              <ToggleButtonGroup
                fullWidth
                size="small"
                sx={toggleGroupSx}
                value={openOutlets}
                onChange={(_, value: string[]) => {
                  const open = value ?? [];
                  update({
                    gates: Object.fromEntries(
                      nodePorts.pump.outlets.map((port) => [String(port), open.includes(String(port))])
                    ),
                  });
                }}
              >
                {nodePorts.pump.outlets.map((port) => (
                  <ToggleButton key={String(port)} value={String(port)}>
                    {String(port).replace('outlet-', '')}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Stack>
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
              <Stack spacing={0.25}>
                <Typography variant="body2">Flow rating</Typography>
                <Typography variant="caption" color="text.secondary">
                  Rated at 700 kPa; actual flow follows the pressure it receives.
                </Typography>
              </Stack>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                sx={toggleGroupSx}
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
            sx={toggleGroupSx}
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
          ? {left: 64, bottom: 12, width: 320, maxHeight: '70vh', borderRadius: 2}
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
        {ruleOfThumb && showDerived && <RuleOfThumbBlock rule={ruleOfThumb} />}
      </Stack>
    </Paper>
  );
}
