import React, {useState, useEffect, useRef, useCallback} from 'react';
import { Joystick } from 'react-joystick-component';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import KeyboardVoiceIcon from '@mui/icons-material/KeyboardVoice';
import MicOffIcon from '@mui/icons-material/MicOff';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import IconButton from "@mui/material/IconButton";
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Popover from '@mui/material/Popover';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';

import useSnackbar from '../hooks/Snackbar';

import useAVControls from '../hooks/AVControls';
import useRobotControls from '../hooks/RobotControls';

import {MeetingProvider, useMeeting} from '../contexts/MeetingContext';

export default function ControllerPage({ connection, updateConnection }) {
  return (
    <MeetingProvider>
      <ControllerPageContent connection={connection} updateConnection={updateConnection}/>
    </MeetingProvider>
  );
}
function valuetext(value) {
  return `${value}`;
}


function ControllerPageContent ({ connection, updateConnection }) {

 

  const workspace = connection.workspace;
  console.log(connection);
  // const protocol = 'udp'
  // const config = { username: 'Testuser', password: 'Testpassword', host:'corelink.hpc.nyu.edu', port: 20012 }
  // const config = { username: 'Testuser', password: 'Testpassword', host:'127.0.0.1', port: 20012 }

  const { 
    receiverIDs
  } = useMeeting();

  // Hooks
  const { SnackbarComponent } = useSnackbar();

  const { 
    toggleAudio, toggleVideo,
    isAudioMuted, isVideoOff,
    videoStreamRef,
    unloadAV, unloadCorelink,
    renderMediaComponent
  }  = useAVControls(connection.user, connection.workspace);

  const {
    handleStart, handleMove, handleStop, handleSliderChange,
    displayInput
  } = useRobotControls();

  // -- 
  useEffect(() => {
    const handleBeforeUnload = (ev) => {
      ev.preventDefault();

      // end media recorders and tracks
      unloadAV();
      // disconnect all senders and receivers
      unloadCorelink();
      
      return ev.returnValue = 'Are you sure you want to close?';
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [receiverIDs, unloadAV, unloadCorelink]);
  
  return (
    <Box
      height="100vh"
    >
    <div className='maindiv'>
      Workspace Name : {workspace}
      <div id='controls'>
        <div id='dock' className='button'>Dock</div>
        <div id='undock' className='button'>Restart</div>
      </div>

      <Grid container spacing={3}>
        <Grid item xs={4}>
          <React.Fragment key="myVideo">
            {!isVideoOff ?
              <video width="400px" ref={videoStreamRef} id="video" autoPlay muted></video>
              :
              <>
                <video width="0px" ref={videoStreamRef} id="video" autoPlay muted hidden></video>
                <Box
                  width="400px"
                  height="100%"
                  display="flex"
                  justifyContent="center"
                  alignItems="center"
                  backgroundColor="lightgrey"
                  fontSize="2rem"
                >
                  {connection.user}
                </Box>
              </>
          }
          </React.Fragment>
        </Grid>

        {receiverIDs.length > 0 ?
          <>
            {receiverIDs.map((obj, i) => {
              return (
                <React.Fragment key={obj.streamID}>
                  {renderMediaComponent(obj.streamID, i)}
                </React.Fragment>
              );
            })}
          </>
        :
          <></>
        }
      </Grid>

    </div>
    
    <div>
    <Box
      sx={{
        position: 'fixed',
        top: 16,
        right: 16,
        width: 250,
        p: 2,
        zIndex: 1300, // stay on top
      }}
    >
      <Paper elevation={4} sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom>
          Motor Controls
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'row', gap: 2 }}>
          {[1, 2, 3, 4, 5].map((val) => (
            <Box key={val} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Typography>{val}</Typography>
              <Slider
                orientation="vertical"
                valueLabelDisplay="auto"
                defaultValue={50}
                aria-label={`Slider ${val}`}
                getAriaValueText={valuetext}
                sx={{ height: 300 }}
                min={0}
                max={270}
                step={0.01}
                onChange={(event, newValue) => handleSliderChange(val, newValue)}
              />
            </Box>
          ))}
        </Box>
      </Paper>
    </Box>
      
    </div>
   
    <Box
      position="fixed"
      width="100vw"
      bottom={0}
      backgroundColor="grey"
      sx={{
        p: 3
      }}
    >
      <Grid
        container
        direction="row"
        justifyContent="space-between"
        alignItems="center"
      >
        <Grid item sx={{ml:4}}>
          <Grid container spacing={7}>
            <Grid item>
              <IconButton onClick={toggleAudio}>
                {isAudioMuted ? <MicOffIcon/> : <KeyboardVoiceIcon/>}
              </IconButton>
            </Grid>
            <Grid item>
              <IconButton onClick={toggleVideo}>
                {isVideoOff ? <VideocamOffIcon/> : <VideocamIcon/>}
              </IconButton>
            </Grid>
          </Grid>
        </Grid>
        <Grid>
        </Grid>
        <Grid item
        >
          <Box
            sx={{
              mr: 15,
              display: 'flex',
              flexDirection: 'row-reverse',
            }}
          >
            <Grid container spacing={3}>
              <Grid item xs={8}>
                <Box
                  width="10vw"
                  sx={{
                    mt: 3,
                  }}
                >
                  Battery: 100%
                </Box>
              </Grid>
              
              <Grid item xs={4}>
                <Joystick
                  start={handleStart}
                  move={handleMove}
                  stop={handleStop}
                  pos={displayInput}
                  size={75}
                />
              </Grid>
            </Grid>
          </Box>
          {SnackbarComponent}
        </Grid>
      </Grid>
    </Box>
    </Box>
  );
};