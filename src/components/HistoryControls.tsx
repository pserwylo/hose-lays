import {IconButton} from '@mui/material';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';

type HistoryControlsProps = {
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
};

export default function HistoryControls({ onUndo, onRedo, canUndo, canRedo }: HistoryControlsProps) {
  const buttonSx = { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' };

  return (
    <>
      <IconButton aria-label="Undo" onClick={onUndo} disabled={!canUndo} sx={buttonSx}>
        <UndoIcon />
      </IconButton>
      <IconButton aria-label="Redo" onClick={onRedo} disabled={!canRedo} sx={buttonSx}>
        <RedoIcon />
      </IconButton>
    </>
  );
}
