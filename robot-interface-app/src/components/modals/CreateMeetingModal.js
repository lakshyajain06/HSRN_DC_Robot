import * as React from 'react';
import {Box, Button, Select, MenuItem, InputLabel, FormControl } from '@mui/material';
// import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Modal from '@mui/material/Modal';
// import TextField from '@mui/material/TextField';
import Paper from '@mui/material/Paper';
import corelink from "../../corelink.lib"
import { useNavigate } from 'react-router-dom';
// import { useEffect } from 'react';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 400,
  bgcolor: 'background.paper',
  border: '2px solid #000',
  boxShadow: 24,
  p: 4,
};

export default function CreateMeetingModal( {label, title, description, connection, updateConnection}) {
  const [open, setOpen] = React.useState(false);
  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);
  const navigate = useNavigate();
  const [workspace, setWorkspace] = React.useState('nyu');

  const createMeeting = async (event) => {
    // prevent default to not reload page
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const workspace = data.get('workspace');
    // add workspace to workspaces array in connection state hook, indicate this user created the meeting
    let updatedWorkspace = connection.workspaces;
    let updatedMeetingIDs = connection.meetingIDs;
    let users = [connection.user];
    let host = connection.user;
    
    // generate meeting ID and save the meeting id in id
    let meetingID = Date.now().toString(32);
    try {
      const response = await fetch('http://localhost:5000/tmp/save', {
          method: 'POST',
          headers: {
              'Content-Type': 'application/json',
          },
          body: JSON.stringify({ workspace, meetingID, users, host})
      });

      if (response.ok) {
          alert('Data saved successfully!');
      } else {
          alert('Failed to save data.');
      }
    } catch (error) {
        console.error('Error saving data:', error);
    }
    
    // update metadata
    updatedWorkspace.push(workspace);
    updatedMeetingIDs.push(meetingID);
    updateConnection({workspaces : updatedWorkspace, meetingIDs : updatedMeetingIDs});
    updateConnection({activeMeeting : meetingID});
    // navigate to controller
    navigate('/controller');
  }

  const handleWSChange = (event) => {
    setWorkspace(event.target.value);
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
        aria-describedby="modal-modal-description"
      >
        <Box sx={style}>
          <Typography id="modal-modal-title" variant="h6" component="h2">
            {title}
          </Typography>
          <Typography id="modal-modal-description" sx={{ mt: 2 }}>
            {description}
          </Typography>
          <Box component="form" onSubmit={createMeeting} noValidate sx={{ mt: 1 }}>
            <FormControl>
              <Select
                required
                fullWidth
                id="workspace"
                name="workspace"
                value={workspace}
                onChange={handleWSChange}
              >
                <MenuItem value="nyu"> NYU </MenuItem>
                <MenuItem value="nyu2"> NYU 2 </MenuItem>
              </Select>
            </FormControl>
            <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
            >
              Create Meeting!
            </Button>
          </Box>
        </Box>
      </Modal>
    </div>
  );
}