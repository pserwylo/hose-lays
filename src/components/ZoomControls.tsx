import {IconButton} from '@mui/material';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import FitScreenIcon from '@mui/icons-material/FitScreen';
import {useReactFlow} from '@xyflow/react';

export default function ZoomControls() {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const buttonSx = { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' };

  return (
    <>
      <IconButton aria-label="Zoom in" onClick={() => zoomIn()} sx={buttonSx}>
        <ZoomInIcon />
      </IconButton>
      <IconButton aria-label="Zoom out" onClick={() => zoomOut()} sx={buttonSx}>
        <ZoomOutIcon />
      </IconButton>
      <IconButton aria-label="Fit to screen" onClick={() => fitView()} sx={buttonSx}>
        <FitScreenIcon />
      </IconButton>
    </>
  );
}
