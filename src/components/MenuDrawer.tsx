import {useState} from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  FormControlLabel,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Switch,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import NoteAddIcon from '@mui/icons-material/NoteAdd';

type MenuDrawerProps = {
  onNewHoseLay: () => void;
  canNewHoseLay: boolean;
  showReadings: boolean;
  onShowReadingsChange: (value: boolean) => void;
};

export default function MenuDrawer({
  onNewHoseLay,
  canNewHoseLay,
  showReadings,
  onShowReadingsChange,
}: MenuDrawerProps) {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const buttonSx = { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' };

  return (
    <>
      <div className="menu-button">
        <IconButton aria-label="Open menu" onClick={() => setOpen(true)} sx={buttonSx}>
          <MenuIcon />
        </IconButton>
      </div>
      <Drawer anchor="left" open={open} onClose={() => setOpen(false)}>
        <Stack sx={{width: 260, p: 1}}>
          <ListItemButton
            disabled={!canNewHoseLay}
            onClick={() => {
              setOpen(false);
              setConfirmOpen(true);
            }}
          >
            <ListItemIcon>
              <NoteAddIcon />
            </ListItemIcon>
            <ListItemText primary="New hose lay" />
          </ListItemButton>
          <ListItem disableGutters>
            <FormControlLabel
              sx={{ml: 1}}
              control={
                <Switch
                  checked={showReadings}
                  onChange={(_, value) => onShowReadingsChange(value)}
                />
              }
              label="Show readings"
            />
          </ListItem>
        </Stack>
      </Drawer>
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Start a new hose lay?</DialogTitle>
        <DialogContent>This clears the current lay. You can undo it afterwards.</DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button
            color="error"
            onClick={() => {
              setConfirmOpen(false);
              onNewHoseLay();
            }}
          >
            New hose lay
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
