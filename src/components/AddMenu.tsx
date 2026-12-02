import {useRef} from 'react';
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
  canAddNode: (type: string) => boolean;
  canAddHose: () => boolean;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
};

export default function AddMenu({
  onAddNode,
  onAddHose,
  canAddNode,
  canAddHose,
  expanded,
  onExpandedChange,
}: AddMenuProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const showInlineButtons = useMediaQuery('(min-width: 600px)');

  return (
    <div className="add-nodes">
      {showInlineButtons ? (
        <>
          {expanded &&
            addableNodes.map((node) => (
              <Button
                key={node.type}
                variant="contained"
                startIcon={node.icon}
                disabled={!canAddNode(node.type)}
                onClick={() => onAddNode(node.type)}
              >
                {node.name}
              </Button>
            ))}
          {expanded &&
            addableHoses.map((hose) => (
              <Button
                key={hose.type}
                variant="contained"
                startIcon={hose.icon}
                disabled={!canAddHose()}
                onClick={() => onAddHose(hose.type)}
              >
                {hose.name}
              </Button>
            ))}
          <IconButton
            ref={buttonRef}
            aria-label={expanded ? 'Close add menu' : 'Add node'}
            onClick={() => onExpandedChange(!expanded)}
            sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
          >
            <AddIcon
              sx={{
                transform: expanded ? 'rotate(45deg)' : 'none',
                transition: 'transform 150ms ease',
              }}
            />
          </IconButton>
        </>
      ) : (
        <>
          <IconButton
            ref={buttonRef}
            aria-label={expanded ? 'Close add menu' : 'Add node'}
            onClick={() => onExpandedChange(!expanded)}
            sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
          >
            <AddIcon
              sx={{
                transform: expanded ? 'rotate(45deg)' : 'none',
                transition: 'transform 150ms ease',
              }}
            />
          </IconButton>
          <Menu
            anchorEl={buttonRef.current}
            open={expanded}
            onClose={() => onExpandedChange(false)}
          >
            {addableNodes.map((node) => (
              <MenuItem
                key={node.type}
                disabled={!canAddNode(node.type)}
                onClick={() => {
                  onAddNode(node.type);
                  onExpandedChange(false);
                }}
              >
                <ListItemIcon>{node.icon}</ListItemIcon>
                {node.name}
              </MenuItem>
            ))}
            {addableHoses.map((hose) => (
              <MenuItem
                key={hose.type}
                disabled={!canAddHose()}
                onClick={() => {
                  onAddHose(hose.type);
                  onExpandedChange(false);
                }}
              >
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
