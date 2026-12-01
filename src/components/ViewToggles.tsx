import {IconButton} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ShowChartIcon from '@mui/icons-material/ShowChart';

type ViewTogglesProps = {
  showTooltips: boolean;
  onToggleTooltips: (value: boolean) => void;
  showDerived: boolean;
  onToggleDerived: (value: boolean) => void;
};

// Stacked above the zoom buttons: the derived-values toggle only appears while
// tooltips are on, since it has nothing to affect otherwise.
export default function ViewToggles({
  showTooltips,
  onToggleTooltips,
  showDerived,
  onToggleDerived,
}: ViewTogglesProps) {
  const buttonSx = { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' };

  return (
    <>
      {showTooltips && (
        <IconButton
          aria-label="Show pressure readings"
          onClick={() => onToggleDerived(!showDerived)}
          color={showDerived ? 'primary' : 'default'}
          sx={buttonSx}
        >
          <ShowChartIcon />
        </IconButton>
      )}
      <IconButton
        aria-label={showTooltips ? 'Hide tooltips' : 'Show tooltips'}
        onClick={() => onToggleTooltips(!showTooltips)}
        color={showTooltips ? 'primary' : 'default'}
        sx={buttonSx}
      >
        {showTooltips ? <VisibilityIcon /> : <VisibilityOffIcon />}
      </IconButton>
    </>
  );
}
