import React, {useState} from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import dayjs, { Dayjs } from 'dayjs';
import { DemoContainer } from '@mui/x-date-pickers/internals/demo';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import './App.css';
import axios from 'axios';

function App() {
  const [user, setUser] = useState(0);
  const [meetings, setMeetings] = useState([]);
  const [startTime, setStartTime] = useState([]);
  const [endTime, setEndTime] = useState([]);

  console.log('startTime = ', startTime);
  console.log('endTime = ', endTime);

  const renderMeetings = () => {
    if (meetings.length === 0) {
      return (
        <Typography variant='p'>No Meeting</Typography>
      );
    }
  };

  return (
    <Box sx={{
      mt: 10,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
    }}>
      <Typography variant="h5">
        User {user}
      </Typography>

      <Box sx={{mt: 2,}}>
        <Typography variant="h7">
          Select User->
        </Typography>
        <Button onClick={() => setUser(0)}>User 0</Button>
        <Button onClick={() => setUser(1)}>User 1</Button>
      </Box>

      <Box sx={{ borderTop: 1, borderBottom: 1, width: 245, p: 2, mt:1, }}>
        <Typography variant="h6">
          Meetings
        </Typography>
        {renderMeetings()}
      </Box>

      <Box sx={{mt:2,}}>
        <Typography variant="h6">Book A Meeting</Typography>
        <br/>
        <Typography variant="p">Start Time</Typography>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <DemoContainer components={['TimePicker']}>
            <TimePicker onChange={(newTime) => setStartTime([newTime.hour(), newTime.minute()])} />
          </DemoContainer>
        </LocalizationProvider>
        <br/>
        <Typography variant="p">End Time</Typography>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <DemoContainer components={['TimePicker']}>
            <TimePicker onChange={(newTime) => setEndTime([newTime.hour(), newTime.minute()])} />
          </DemoContainer>
        </LocalizationProvider>
        <Button variant="contained" sx={{mt: 2,}}>Book</Button>
      </Box>
    </Box>
  );
}

export default App;
