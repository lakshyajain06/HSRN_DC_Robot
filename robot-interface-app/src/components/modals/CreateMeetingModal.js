import * as React from 'react';
import {Box, Button, Select, MenuItem, InputLabel, FormControl } from '@mui/material';
// import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Modal from '@mui/material/Modal';
// import TextField from '@mui/material/TextField';
import Paper from '@mui/material/Paper';
import corelink from "../../corelink.lib";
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
  const [workspace, setWorkspace] = React.useState('Holodeck');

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
    
    // generate meeting ID for now
    let meetingID = Date.now().toString(32);
    
    /** HANDSHAKE START **/

    let response = "";
    let sender = connection.senderID;

    const run = async () => {
      try {
        if (sender) {
          let msg = "createMeeting";
          let header = {
            user: connection.user
          }
          console.log("Sending: " + JSON.stringify(msg) + " from " + sender);
          
          let buffer = new TextEncoder().encode(msg);
          response = await corelink.send(sender, buffer, header);
        }
      } catch (err) {
        console.log(err);
      }  
    }
    
    if (connection.user) {  // Connected to client
      run();
    }

    let statemgmt_stream = await corelink.listStreams({workspaces: workspace, types: 'statemgmt'}).catch((err) => { console.log(err) });
    if (statemgmt_stream.senderList.length == 0) {
      console.log("Statemgmt not found.")
    } else {
      console.log("Statemgmt Stream: " + JSON.stringify(statemgmt_stream.senderList)); // streamID
    }
    
    meetingID = response;
    if (sender) {
      meetingID = sender;
    }
    
/** HANDSHAKE END **/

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
                <MenuItem value="Holodeck"> Holodeck </MenuItem>
                <MenuItem value="Infinite"> Infinite </MenuItem>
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