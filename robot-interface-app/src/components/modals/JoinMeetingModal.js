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
      let server_data = [];
      // validate meetingID
      try {
        const response = await fetch('http://localhost:5000/tmp/save', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });
  
        if (response.ok) {
            server_data = await response.json();
        } else {
            alert('Something bad happened...');
        }
      } catch (error) {
          console.error('Error saving data:', error);
      }
      
      const entry = server_data.find(entry => data.get('meetingid') === entry.meetingID);
      if (entry) {
        console.log("Joining...");
        const newUser = connection.user;
        const meetingID = entry.meetingID;
        try {
          const response = await fetch('http://localhost:5000/tmp/save', {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
              },
              body: JSON.stringify({ newUser, meetingID })
          });
    
          if (response.ok) {
              alert('Ready to join!');
          } else {
              alert('Something bad happened...');
          }
        } catch (error) {
            console.error('Error saving data:', error);
        }

        // add workspace to workspaces array in connection state hook
        let updatedWorkspace = connection.workspaces;
        let updatedMeetingIDs = connection.meetingIDs;
        updatedWorkspace.push(entry.workspace);
        updatedMeetingIDs.push(entry.meetingID);
        updateConnection({workspaces : updatedWorkspace, meetingIDs : updatedMeetingIDs});
        updateConnection({activeMeeting : entry.meetingID});

        // navigate to controller
        console.log(connection);
        navigate('/controller');
      } else {
        alert('Meeting does not exist'); 
      }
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
                    {/* <TextField
                    margin="normal"
                    required
                    fullWidth
                    id="workspace"
                    label="Workspace"
                    name="workspace"
                    autoComplete="Workspace"
                    autoFocus
                    /> */}
                    <TextField
                    margin="normal"
                    required
                    fullWidth
                    id="meetingid"
                    label="Meeting ID"
                    name="meetingid"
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