import {useState} from 'react';
import {
  Button,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  FormControlLabel,
  FormHelperText,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import NoteAddIcon from '@mui/icons-material/NoteAdd';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import examples, {type Example} from '../graph/examples';

type MenuDrawerProps = {
  onNewHoseLay: (example: Example) => void;
  canNewHoseLay: boolean;
  showDerived: boolean;
  onToggleDerived: (value: boolean) => void;
};

export default function MenuDrawer({
  onNewHoseLay,
  canNewHoseLay,
  showDerived,
  onToggleDerived,
}: MenuDrawerProps) {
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
                <ListItemText primary={example.label} secondary={example.summary} />
              </ListItemButton>
            ))}
          </Collapse>
          <Divider sx={{my: 1}} />
          <Typography variant="overline" sx={{px: 2, color: 'text.secondary'}}>
            Settings
          </Typography>
          <FormControlLabel
            sx={{mx: 2}}
            control={
              <Switch
                checked={showDerived}
                onChange={(event) => onToggleDerived(event.target.checked)}
              />
            }
            label="Show pressure loss"
          />
          <FormHelperText sx={{mx: 2, my: 0}}>
            Turn this off to work out the pressure losses yourself before letting the system
            show you the answer.
          </FormHelperText>
        </Stack>
      </Drawer>
      <Dialog open={pending !== null} onClose={() => setPending(null)}>
        <DialogTitle>Start a new hose lay?</DialogTitle>
        <DialogContent>
          This clears the current lay and loads "{pending?.label}
          {pending?.summary ? ` — ${pending.summary}` : ''}". You can undo it afterwards.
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
