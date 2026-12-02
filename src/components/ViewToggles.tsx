import {IconButton} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

type ViewTogglesProps = {
  showTooltips: boolean;
  onToggleTooltips: (value: boolean) => void;
};

// Stacked above the zoom buttons. The pressure-loss toggle now lives in the
// menu drawer under Settings.
export default function ViewToggles({
  showTooltips,
  onToggleTooltips,
}: ViewTogglesProps) {
  const buttonSx = { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' };

  return (
    <IconButton
      aria-label={showTooltips ? 'Hide tooltips' : 'Show tooltips'}
      onClick={() => onToggleTooltips(!showTooltips)}
      color={showTooltips ? 'primary' : 'default'}
      sx={buttonSx}
    >
      {showTooltips ? <VisibilityIcon /> : <VisibilityOffIcon />}
    </IconButton>
  );
}
