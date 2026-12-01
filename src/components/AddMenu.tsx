import {useEffect, useRef, useState} from 'react';
import {Button, IconButton, ListItemIcon, Menu, MenuItem, useMediaQuery} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import {assetUrl} from '../assets.ts';

const addableNodes = [
  { type: 'hydrant', name: 'Hydrant', icon: <img className="add-node-icon" src={assetUrl('standpipe.png')} alt="" /> },
  { type: 'pump', name: 'Pump', icon: <img className="add-node-icon" src={assetUrl('pumper.png')} alt="" /> },
  { type: 'gatedY', name: 'Gated Y', icon: <img className="add-node-icon" src={assetUrl('gated-y.png')} alt="" /> },
  { type: 'branch', name: 'Branch', icon: <img className="add-node-icon" src={assetUrl('branch.png')} alt="" /> },
];

const addableHoses = [
  { type: 'hose64', name: 'Hose 64', icon: <span className="hose-swatch" style={{ height: '10px' }} /> },
  { type: 'hose38', name: 'Hose 38', icon: <span className="hose-swatch" style={{ height: '6px' }} /> },
  { type: 'hose25', name: 'Hose 25', icon: <span className="hose-swatch" style={{ height: '4px' }} /> },
];

type AddMenuProps = {
  onAddNode: (type: string) => void;
  onAddHose: (type: string) => void;
};

export default function AddMenu({ onAddNode, onAddHose }: AddMenuProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const showInlineButtons = useMediaQuery('(min-width: 600px)');

  useEffect(() => {
    setMenuAnchor(buttonRef.current);
  }, []);

  return (
    <div className="add-nodes">
      {showInlineButtons ? (
        <>
          {addableNodes.map((node) => (
            <Button
              key={node.type}
              variant="contained"
              startIcon={node.icon}
              onClick={() => onAddNode(node.type)}
            >
              {node.name}
            </Button>
          ))}
          {addableHoses.map((hose) => (
            <Button
              key={hose.type}
              variant="contained"
              startIcon={hose.icon}
              onClick={() => onAddHose(hose.type)}
            >
              {hose.name}
            </Button>
          ))}
        </>
      ) : (
        <>
          <IconButton
            ref={buttonRef}
            aria-label={menuAnchor ? 'Close add menu' : 'Add node'}
            onClick={() => setMenuAnchor(menuAnchor ? null : buttonRef.current)}
            sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
          >
            <AddIcon
              sx={{
                transform: menuAnchor ? 'rotate(45deg)' : 'none',
                transition: 'transform 150ms ease',
              }}
            />
          </IconButton>
          <Menu
            anchorEl={menuAnchor}
            open={Boolean(menuAnchor)}
            onClose={() => setMenuAnchor(null)}
          >
            {addableNodes.map((node) => (
              <MenuItem key={node.type} onClick={() => onAddNode(node.type)}>
                <ListItemIcon>{node.icon}</ListItemIcon>
                {node.name}
              </MenuItem>
            ))}
            {addableHoses.map((hose) => (
              <MenuItem key={hose.type} onClick={() => onAddHose(hose.type)}>
                <ListItemIcon>{hose.icon}</ListItemIcon>
                {hose.name}
              </MenuItem>
            ))}
          </Menu>
        </>
      )}
    </div>
  );
}
