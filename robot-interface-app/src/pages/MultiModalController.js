import React, { useState, useEffect, useRef, useCallback } from 'react';
import corelink from "../corelink.lib";
import { Joystick } from 'react-joystick-component';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import KeyboardVoiceIcon from '@mui/icons-material/KeyboardVoice';
import MicOffIcon from '@mui/icons-material/MicOff';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";



// Create a buffer for c
function str2ab(str) {
  const buf = new window.ArrayBuffer(str.length);
  const bufView = new window.Uint8Array(buf);
  for (let i = 0; i < str.length; i += 1) {
    bufView[i] = str.charCodeAt(i);
  }
  return buf;
}


export default function ControllerPage({ connection, updateConnection }) {
  // Control Variables
  const [streamCount, setStreamCount] = useState(3); 
  const [latency, setLatency] = useState(100); 
  const [jitter, setJitter] = useState(50); 

  const workspace = 'test-robot';
  const protocol = 'udp';
  const config = { username: 'Testuser', password: 'Testpassword', host: 'corelink.hpc.nyu.edu', port: 20012 };
  const typeSender = 'robotControl';
  const typeReceiver = ['robotVideo'];

  // State variables
  const [initMediaSource, setInitMediaSource] = useState(false);
  const [videoSenderID, setVideoSenderID] = useState(null);
  const [audioSenderID, setAudioSenderID] = useState(null);
  const [controlSenderID, setControlSenderID] = useState(null);
  const [receiverIDs, setReceiverIDs] = useState([]);
  const [isAudioMuted, setIsAudioMuted] = useState(true);
  const [isVideoOff, setIsVideoOff] = useState(true);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [isSnackbarOpen, setIsSnackbarOpen] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  // Refs
  const mediaSource = useRef();
  const videoElement = useRef(null);
  const mediaSourceBuffers = useRef([]);
  const mediaSources = useRef([]);
  const updateBuffers = useRef([]);
  const mediaRefs = useRef([]);
  const audioStreamRef = useRef(null);
  const videoStreamRef = useRef(null);
  const sourceBuffer = useRef([]);
  const mediaRecorder = useRef(null);
  const audioMediaRecorder = useRef(null);

  // Helper function for artificial delay
  const applyLatencyAndJitter = (callback) => {
    const delay = latency + (Math.random() * jitter - jitter / 2);
    setTimeout(callback, delay);
  };

  const showSnackbar = (message) => {
    setSnackbarMessage(message);
    setIsSnackbarOpen(true);
  };

  const handleSnackbarClose = () => setIsSnackbarOpen(false);

  const toggleAudio = useCallback(async () => {
    if (audioSenderID) {
      try {
        if (isAudioMuted) {
          if (!audioStreamRef.current || audioStreamRef.current.getTracks().every(track => track.readyState === 'ended')) {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;
            audioMediaRecorder.current = new MediaRecorder(stream, {
              audioBitsPerSecond: 128000,
              mimeType: 'audio/webm',
            });
            audioMediaRecorder.current.ondataavailable = (data) => {
              if (data.data.size > 0) {
                data.data.arrayBuffer().then((buffer) => {
                  applyLatencyAndJitter(() => corelink.send(audioSenderID, buffer, { type: 'audio' }));
                });
              }
            };
          }
          audioMediaRecorder.current.start(10);
          showSnackbar('Audio unmuted');
        } else {
          audioMediaRecorder.current.stop();
          showSnackbar('Audio muted');
        }
        setIsAudioMuted(!isAudioMuted);
      } catch (error) {
        console.error('Error toggling audio:', error);
        showSnackbar('Error toggling audio');
      }
    }
  }, [isAudioMuted, audioSenderID]);

  const toggleVideo = useCallback(async () => {
    if (videoSenderID) {
      try {
        if (isVideoOff) {
          if (!videoStreamRef.current || videoStreamRef.current.getTracks().every(track => track.readyState === 'ended')) {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            videoStreamRef.current = stream;
            mediaRecorder.current = new MediaRecorder(stream, {
              videoBitsPerSecond: 50000,
              mimeType: 'video/webm;codecs=vp9',
            });
            mediaRecorder.current.ondataavailable = (data) => {
              if (data.data.size > 0) {
                data.data.arrayBuffer().then((buffer) => {
                  applyLatencyAndJitter(() => corelink.send(videoSenderID, buffer, { type: 'video' }));
                });
              }
            };
          }
          mediaRecorder.current.start(1000);
          showSnackbar('Video turned on');
        } else {
          mediaRecorder.current.stop();
          showSnackbar('Video turned off');
        }
        setIsVideoOff(!isVideoOff);
      } catch (error) {
        console.error('Error toggling video:', error);
        showSnackbar('Error toggling video');
      }
    }
  }, [isVideoOff, videoSenderID]);

  useEffect(() => {
    const initCorelinkData = async () => {
      for (let i = 0; i < streamCount; i++) {
        await corelink.createSender({
          workspace: 'test-robot', protocol: 'ws', type: `browser-video-${i}`,
        }).then((id) => setVideoSenderID(id)).catch(e => console.log(e));
      }

      await corelink.createSender({
        workspace: 'test-robot', protocol: 'ws', type: 'robotControl',
      }).then((id) => setControlSenderID(id)).catch(e => console.log(e));

      await corelink.createSender({
        workspace: 'test-robot', protocol: 'ws', type: 'browser-audio',
      }).then((id) => setAudioSenderID(id)).catch(e => console.log(e));

      await corelink.createReceiver({
        workspace: "test-robot", protocol: "ws", echo: true, alert: true,
      }).then(streamIDs => setReceiverIDs(streamIDs)).catch(e => console.log(e));
    };

    corelink.on('receiver', async (data) => {
      const newStreams = await corelink.listStreams({ workspaces: ['test-robot'] });
      for (let i = 0; i < newStreams.senderList.length; i++) {
        if (newStreams.senderList[i].type.includes('browser-video') || newStreams.senderList[i].type === 'browser-audio') {
          let found = receiverIDs.some((id) => id.streamID === newStreams.senderList[i].streamID);
          if (!found) {
            await corelink.subscribe({ streamIDs: [newStreams.senderList[i].streamID] }).catch(e => console.log(e));
            setReceiverIDs((prev) => [...prev, newStreams.senderList[i]]);
          }
        }
      }
    });

    if (initMediaSource && receiverIDs.length === 0) initCorelinkData();
  }, [initMediaSource, receiverIDs, streamCount]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (controlSenderID) {
        applyLatencyAndJitter(() => corelink.send(controlSenderID, str2ab(JSON.stringify({ left: wheels.current.l, right: wheels.current.r })), { type: 'robot-control' }));
      }
    }, 50);
    return () => clearInterval(interval);
  }, [controlSenderID]);

  return (
    <Box height="100vh">
      <Box position="fixed" width="100vw" bottom={0} backgroundColor="grey" sx={{ p: 3 }}>
        <Grid container direction="row" justifyContent="space-between" alignItems="center">
          <Grid item sx={{ ml: 4 }}>
            <Grid container spacing={7}>
              <Grid item>
                <IconButton onClick={toggleAudio}>
                  {isAudioMuted ? <MicOffIcon /> : <KeyboardVoiceIcon />}
                </IconButton>
              </Grid>
              <Grid item>
                <IconButton onClick={toggleVideo}>
                  {isVideoOff ? <VideocamOffIcon /> : <VideocamIcon />}
                </IconButton>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Box>
      <Snackbar
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        open={isSnackbarOpen}
        autoHideDuration={3000}
        onClose={handleSnackbarClose}
        message={snackbarMessage}
      />
    </Box>
  );
}
