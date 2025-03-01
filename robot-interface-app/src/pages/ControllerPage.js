import React, {useState, useEffect, useRef, useCallback} from 'react';
import { Joystick } from 'react-joystick-component';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import KeyboardVoiceIcon from '@mui/icons-material/KeyboardVoice';
import MicOffIcon from '@mui/icons-material/MicOff';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import IconButton from "@mui/material/IconButton";
import Button from '@mui/material/Button';
import Slider from '@mui/material/Slider';
import Typography from '@mui/material/Typography';
import MuiInput from '@mui/material/Input';
import { styled } from '@mui/material/styles';

import useSnackbar from '../hooks/Snackbar';
import useCorelink from '../hooks/Corelink';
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

function ControllerPageContent ({ connection, updateConnection }) {
  // const workspace = 'test-robot';
  const workspace = connection.workspace;
  const protocol = 'udp'
  const config = { username: 'Testuser', password: 'Testpassword', host:'corelink.hpc.nyu.edu', port: 20012 }
  // const config = { username: 'Testuser', password: 'Testpassword', host:'127.0.0.1', port: 20012 }
  // const datatype = ['robot']
  const typeSender = 'robotControl'
  const typeReceiver = ['robotVideo']
  const Input = styled(MuiInput)`width: 42px;`;


  let meetingID = "";
  if (connection.activeMeeting === null) {
    console.log("No active meeting found");
  } else {
    meetingID = connection.activeMeeting;
  }

  const { 
    receiverIDs, setReceiverIDs,
    initMediaSource, setInitMediaSource
  } = useMeeting();

  // State variables
  const mediaRecorder = useRef(null);
  const audioMediaRecorder = useRef(null);
  const videoElement = useRef(null);
  const mediaSource = useRef(null);

  const streamMeta = {meetingID: meetingID};

  // Hooks
  const { SnackbarComponent } = useSnackbar();
  const {
    unloadCorelink
  } = useCorelink({connection, mediaRecorder, audioMediaRecorder, streamMeta});
  
  const { 
    toggleAudio, toggleVideo, setLogging,
    handleLatencySliderChange, handleLatencyInputChange, handleBlur, handleJitterBlur, handleJitterInputChange,
    isAudioMuted, isVideoOff, jitter, averageLatency,
    videoStreamRef, audioStreamRef, myReceiverIndex,
    unloadAV, 
    renderMediaComponent,
  }  = useAVControls({mediaRecorder, audioMediaRecorder});

  const {
    handleStart, handleMove, handleStop,
    displayInput
  } = useRobotControls();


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


  useEffect(() => {
    if (!initMediaSource) {
      mediaSource.current = new MediaSource();
      videoElement.current.src = URL.createObjectURL(mediaSource.current);
      mediaSource.current.addEventListener('sourceopen', run);
    }

    // mediaSource.addEventListener('sourceopen', run)

    async function run() {
      if (!initMediaSource) {
        setInitMediaSource(true);
      }
    }
  }, [initMediaSource, setInitMediaSource, mediaSource]);

  return (
    <Box
      height="100vh"
    >
    <div className='maindiv'>
      Meeting ID : {meetingID}
      <div id='controls'>
        <div id='dock' className='button'>Dock</div>
        <div id='undock' className='button'>Restart</div>
      </div>

      <video heigh="0px" width ="0px" ref={videoElement} id="video" autoPlay muted hidden></video>
      <Grid container spacing={3}>
        {receiverIDs.length > 0 ?
          <>
            {receiverIDs.map((obj, i) => {
              return(renderMediaComponent(obj.streamID, i))
            })}
          </>
        :
          <></>
        }
      </Grid>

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

        <Grid item>
          <Button variant="contained" onClick={() => {setLogging(prev => !prev)}}>Toggle Logs</Button>
        </Grid>
        <Grid item>
          <Box sx={{ width: 200 }}>
            <Typography id="input-slider" gutterBottom>
              Average Latency (ms)
            </Typography>
            <Slider
              value={typeof averageLatency === 'number' ? averageLatency : 0}
              onChange={handleLatencySliderChange}
              aria-labelledby="input-slider"
            />
          </Box>
        </Grid>
        <Grid item>
          <Input
            value={averageLatency}
            size="small"
            onChange={handleLatencyInputChange}
            onBlur={handleBlur}
            inputProps={{
              step: 10,
              min: 0,
              max: 100,
              type: 'number',
              'aria-labelledby': 'input-slider',
            }}
          />
        </Grid>
        <Grid item>
          <Typography id="input-slider" gutterBottom>
            Jitter:
          </Typography>
        </Grid>
        <Grid item>
          <Input
            value={jitter}
            size="small"
            onChange={handleJitterInputChange}
            onBlur={handleJitterBlur}
            inputProps={{
              step: 2,
              min: 0,
              max: 20,
              type: 'number',
              'aria-labelledby': 'input-slider',
            }}
          />
        </Grid>

        <Grid item>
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