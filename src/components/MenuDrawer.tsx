import {useState} from 'react';
import {
  Button,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import NoteAddIcon from '@mui/icons-material/NoteAdd';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import examples, {type Example} from '../graph/examples';

type MenuDrawerProps = {
  onNewHoseLay: (example: Example) => void;
  canNewHoseLay: boolean;
};

export default function MenuDrawer({ onNewHoseLay, canNewHoseLay }: MenuDrawerProps) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [pending, setPending] = useState<Example | null>(null);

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
            onClick={() => setExpanded((current) => !current)}
          >
            <ListItemIcon>
              <NoteAddIcon />
            </ListItemIcon>
            <ListItemText primary="New hose lay" />
            {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </ListItemButton>
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            {examples.map((example) => (
              <ListItemButton
                key={example.id}
                sx={{pl: 4}}
                onClick={() => {
                  setOpen(false);
                  setPending(example);
                }}
              >
                <ListItemText primary={example.label} />
              </ListItemButton>
            ))}
          </Collapse>
        </Stack>
      </Drawer>
      <Dialog open={pending !== null} onClose={() => setPending(null)}>
        <DialogTitle>Start a new hose lay?</DialogTitle>
        <DialogContent>
          This clears the current lay and loads "{pending?.label}". You can undo it afterwards.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPending(null)}>Cancel</Button>
          <Button
            color="error"
            onClick={() => {
              if (pending) onNewHoseLay(pending);
              setPending(null);
            }}
          >
            New hose lay
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
