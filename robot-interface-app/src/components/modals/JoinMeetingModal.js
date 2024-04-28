import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Modal from '@mui/material/Modal';
import TextField from '@mui/material/TextField';
import { useNavigate } from 'react-router-dom';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 400,
  bgcolor: 'background.default',
  border: '2px solid #000',
  boxShadow: 24,
  p: 4,
};

export default function JoinMeetingModal( {label, title, description, connection, updateConnection }) {
    const [open, setOpen] = React.useState(false);
    const handleOpen = () => setOpen(true);
    const handleClose = () => setOpen(false);
    const navigate = useNavigate();
  
    const joinMeeting = async (event) => {
      // prevent default to not reload page
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const workspace = data.get('workspace');
      // add workspace to workspaces array in connection state hook
      let updatedConn = connection.workspaces;
      let tags = [];
      updatedConn.push([workspace, tags]);
      updateConnection(updatedConn);
      // navigate to controller
      navigate('/controller');
    }

    return (
      <div>
        <Paper elevation={3}>
            <Button onClick={handleOpen} style={{width: "400px", height: "50px"}}>{label}</Button>
        </Paper>
        <Modal
          open={open}
          onClose={handleClose}
          aria-labelledby="modal-modal-title"
          aria-describedby="modal-modal-description">
            <Box sx={style}>
                <Typography id="modal-modal-title" variant="h6" component="h2">
                {title}
                </Typography>
                <Typography id="modal-modal-description" sx={{ mt: 2 }}>
                {description}
                </Typography>
                <Box component="form" onSubmit={joinMeeting} noValidate sx={{ mt: 1 }}>
                    <TextField
                    margin="normal"
                    required
                    fullWidth
                    id="workspace"
                    label="Workspace"
                    name="workspace"
                    autoComplete="Workspace"
                    autoFocus
                    />
                    <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    sx={{ mt: 3, mb: 2 }}
                    >
                    Join Meeting!
                    </Button>
                </Box>
            </Box>
        </Modal>
      </div>
    );
  }