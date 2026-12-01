import {IconButton} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';

type DeleteButtonProps = {
  onDelete: () => void;
  canDelete: boolean;
};

export default function DeleteButton({ onDelete, canDelete }: DeleteButtonProps) {
  return (
    <IconButton
      aria-label="Delete selected"
      onClick={onDelete}
      disabled={!canDelete}
      sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
    >
      <DeleteIcon />
    </IconButton>
  );
}
