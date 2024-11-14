import React, {useState, useEffect, useRef, useCallback} from 'react';
import corelink from "../corelink.lib"
import { Joystick } from 'react-joystick-component';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import KeyboardVoiceIcon from '@mui/icons-material/KeyboardVoice';
import MicOffIcon from '@mui/icons-material/MicOff';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import Button from '@mui/material/Button';
import Slider from '@mui/material/Slider';
import Typography from '@mui/material/Typography';
import MuiInput from '@mui/material/Input';
import { styled } from '@mui/material/styles';


function str2ab(str) {
  const buf = new window.ArrayBuffer(str.length) // 2 bytes for each char
  const bufView = new window.Uint8Array(buf)
  for (let i = 0; i < str.length; i += 1) {
    bufView[i] = str.charCodeAt(i)
  }
  return buf
}

export default function ControllerPage ({ connection, updateConnection }) {
  // const workspace = 'Holodeck'
  const workspace = 'test-robot';
  const protocol = 'udp'
  const config = { username: 'Testuser', password: 'Testpassword', host:'corelink.hpc.nyu.edu', port: 20012 }
  // const config = { username: 'Testuser', password: 'Testpassword', host:'127.0.0.1', port: 20012 }
  // const datatype = ['robot']
  const typeSender = 'robotControl'
  const typeRecevier = ['robotVideo']
  const VIDEO_TIMESLICE = 10;
  const MAX_LATENCY = 100;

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
  const [isLogging, setLogging] = useState(false);
  const [averageLatency, setAverageLatency] = useState(0);
  const [jitter, setJitter] = useState(0);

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
  const myReceiverID = useRef(null);
  const myReceiverIndex = useRef(null);
  // --

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Latency will now be centered around average artificial latency, and we can specify variance through jitter
  // (think sampling from a normal distribution with mean of {averageLatency} and variance of {jitter})
  function getLatency(mean, variance) {
    let u = 1 - Math.random();
    let v = Math.random();
    let z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    let standardDeviation = Math.sqrt(variance);
    return Math.abs(z * standardDeviation + mean);
  }

  const showSnackbar = (message) => {
    setSnackbarMessage(message);
    setIsSnackbarOpen(true);
  }

  const handleSnackbarClose = () => setIsSnackbarOpen(false);

  const Input = styled(MuiInput)`
    width: 42px;
  `;

  const handleLatencySliderChange = (event, newValue) => {
    setAverageLatency(newValue);
  };
  const handleLatencyInputChange = (event) => {
    setAverageLatency(event.target.value === '' ? 0 : Number(event.target.value));
  };
  const handleBlur = () => {
    if (averageLatency < 0) {
      setAverageLatency(0);
    } else if (averageLatency > MAX_LATENCY) {
      setAverageLatency(MAX_LATENCY);
    }
  };

  const handleJitterInputChange = (event) => {
    setJitter(event.target.value === '' ? 0 : Number(event.target.value));
  };
  const handleJitterBlur = () => {
    if (jitter < 0) {
      setJitter(0);
    }
  };


  const lastAppendTimestamps = receiverIDs.map(() => null);
  let lastReceivedCorelink = null;
  let lastMediaRecorderAvailable = null;

  const toggleAudio = useCallback(async () => {
    if (audioSenderID) {
      try {
        if (!audioMediaRecorder.current || audioStreamRef.current.getTracks().every(track => track.readyState === 'ended')) {
          audioStreamRef.current?.getTracks().forEach(track => track.stop());
          const stream = await navigator.mediaDevices.getUserMedia({audio: true});
          audioStreamRef.current = stream;

          if (audioMediaRecorder.current) {
            audioMediaRecorder.current.stream.getTracks().forEach(track => track.stop());
          }

          audioMediaRecorder.current = new MediaRecorder(stream, {
            audioBitsPerSecond: 128000,
            mimeType: 'audio/webm',
          });
          audioMediaRecorder.current.ondataavailable = (data) => {
            if (data.data.size > 0) {
              data.data.arrayBuffer().then((buffer) => {
                if (audioSenderID) {
                  corelink.send(audioSenderID, buffer, {type: 'audio'});
                }
              });
            }
          };

          console.log('Starting audioMediaRecorder');
          audioMediaRecorder.current.start(10);
          showSnackbar('Audio started');
          setIsAudioMuted(false);
        } else if (audioMediaRecorder.current.state === 'paused') {
          console.log('Resuming audioMediaRecorder');
          audioMediaRecorder.current.resume();
          showSnackbar('Audio resumed');
          setIsAudioMuted(false);
        } else {
          console.log('Stopping audioMediaRecorder');
          audioMediaRecorder.current.stop();
          audioStreamRef.current.getTracks().forEach(track => track.stop());
          showSnackbar('Video stopped');
          setIsAudioMuted(true);
        }
      } catch (error) {
        console.error('Error toggling audio:', error);
        showSnackbar('Error toggling audio');
      }
    }
  }, [isAudioMuted, audioSenderID]);

  const toggleVideo = useCallback(async () => {
    if (videoSenderID) {
      try {
        if (!mediaRecorder.current || videoStreamRef.current.getTracks().every(track => track.readyState === 'ended')) {
          videoStreamRef.current?.getTracks().forEach(track => track.stop());
          const stream = await navigator.mediaDevices.getUserMedia({video: true});
          videoStreamRef.current = stream;

          if (mediaRecorder.current) {
            mediaRecorder.current.stream.getTracks().forEach(track => track.stop());
          }

          mediaRecorder.current = new MediaRecorder(stream, {
            videoBitsPerSecond: 50000,
            mimeType: 'video/webm;codecs=vp9',
          });

          mediaRecorder.current.ondataavailable = (data) => {
            if (data.data.size > 0) {
              data.data.arrayBuffer().then(async (buffer) => {
                if (videoSenderID) {
                  if (myReceiverIndex != null & mediaSourceBuffers.current[myReceiverIndex.current] != null) {
                    mediaSourceBuffers.current[myReceiverIndex.current].appendBuffer(buffer);
                  }
                  await sleep(ARTIFICIAL_LATENCY + getJitter(5, 20));
                  corelink.send(videoSenderID, buffer, {type: 'video'});
                }
              });
            }
          };

          console.log('Starting MediaRecorder');
          mediaRecorder.current.start(VIDEO_TIMESLICE);
          showSnackbar('Video started');
          setIsVideoOff(false);
        } else if (mediaRecorder.current.state === 'paused') {
          console.log('Resuming MediaRecorder');
          mediaRecorder.current.resume();
          showSnackbar('Video resumed');
          setIsVideoOff(false);
        } else {
          console.log('Stopping MediaRecorder');
          mediaRecorder.current.stop();
          videoStreamRef.current.getTracks().forEach(track => track.stop());
          showSnackbar('Video stopped');
          setIsVideoOff(true);
        }
      }
      catch (error) {
        console.error('Error toggling video:', error);
        showSnackbar('Error toggling video');
      }
    }
  }, [isVideoOff, videoSenderID, averageLatency]);

  useEffect(() => {
    const handleBeforeUnload = (ev) => {
      ev.preventDefault();

      if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
        mediaRecorder.current.stop();
      }

      if (audioMediaRecorder.current && audioMediaRecorder.current.state !== 'inactive') {
        audioMediaRecorder.current.stop();
      }

      videoStreamRef.current?.getTracks().forEach(track => track.stop());
      audioStreamRef.current?.getTracks().forEach(track => track.stop());

      corelink.disconnect({types: 'browser-video'});
      corelink.disconnect({types: 'browser-audio'});
      corelink.disconnect({types: 'robotControl'});
      corelink.disconnect({workspaces: 'Holodeck'});
      corelink.disconnect({workspaces: 'test-robot', types: 'robotControl'});
      corelink.disconnect({types: 'browser-video', workspaces: 'test-robot'});
      corelink.disconnect({types: 'browser-audio', workspaces: 'test-robot'});
      return ev.returnValue = 'Are you sure you want to close?';
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [receiverIDs]);

  useEffect(() => {
    if (!initMediaSource) {
      corelink.setDebug(false);
      mediaSource.current = new MediaSource();
      videoElement.current.src = URL.createObjectURL(mediaSource.current);
      mediaSource.current.addEventListener('sourceopen', run);
    }

    // mediaSource.addEventListener('sourceopen', run)
  }, []);

  useEffect(() => {
    const initCorelinkData = async () => {
      await corelink.createSender({
        workspace: 'test-robot', protocol: 'ws', type: 'browser-video',
      }).then((id) => setVideoSenderID(id)).catch(e => console.log(e));

      const senderID = await corelink.createSender({
        workspace: 'test-robot', protocol: 'ws', type: 'robotControl',
      }).then((id) => setControlSenderID(id)).catch(e => console.log(e));

      await corelink.createSender({
        workspace: 'test-robot', protocol: 'ws', type: 'browser-audio',
      }).then((id) => setAudioSenderID(id)).catch(e => console.log(e));

      await corelink.createReceiver({
        workspace: "test-robot", protocol: "ws", echo: true, alert: true, subscribe: false
      }).then(response => {
        myReceiverID.current = response.streamID;
        response.streamList.map(async stream => {
          if (stream.user !== connection.user) {
            try {
              await corelink.subscribe({ streamIDs: [stream.streamID] });

              const newStream = {
                streamID: stream.streamID,
                type: stream.type,
                meta: stream.meta || '',
                user: stream.user || '',
                apps: stream.apps || []
              };

              setReceiverIDs(prev => {
                console.log('Current receiverIDs:', prev);
                console.log('Adding new stream:', newStream);
                return [...prev, newStream];
              });
            } catch (e) {
              console.error('Error subscribing to stream:', e);
            }
          }
        });
        setReceiverIDs(response.streamList)
      }).catch(e => console.log(e));

      // await corelink.addWorkspace("test-robot");
    }

    corelink.on('receiver', async (data) => {
      if (data.streamID && (data.type === 'browser-video' || data.type === 'browser-audio')) {
        const existingStream = receiverIDs.find(stream => stream.streamID === data.streamID);
        if (!existingStream && data.streamID !== videoSenderID && data.streamID !== audioSenderID) {
          try {
            await corelink.subscribe({ streamIDs: [data.streamID] });

            const newStream = {
              streamID: data.streamID,
              type: data.type,
              meta: data.meta || '',
              user: data.user || '',
              apps: data.apps || []
            };

            setReceiverIDs(prev => {
              console.log('Current receiverIDs:', prev);
              console.log('Adding new stream:', newStream);
              return [...prev, newStream];
            });
          } catch (e) {
            console.error('Error subscribing to stream:', e);
          }
        } else {
          console.log(`Stream ${data.streamID} already exists or is own sender`);
        }
      }
    });

    corelink.on('sender', async (data) => {
      if (mediaRecorder.current) {
        mediaRecorder.current.stop();
        mediaRecorder.current.start(VIDEO_TIMESLICE);
      }
      if (audioMediaRecorder.current) {
        audioMediaRecorder.current.stop();
        audioMediaRecorder.current.start(10);
      }
    });

    corelink.on('data', (streamID, data, header) => {
      if (header.type === 'video' || header.type === 'audio') {
        const index = receiverIDs.findIndex(x => x.streamID === streamID);
        if (mediaSourceBuffers.current[index]
            && !mediaSourceBuffers.current[index].updating
            && updateBuffers.current[index].length === 0
            && mediaSources.current[index].readyState === 'open'
        ) {
          try {
            mediaSourceBuffers.current[index].appendBuffer(data);
            if (isLogging) {
              const currentTime = performance.now();
              if (lastAppendTimestamps[index]) {
                const timeDifference = currentTime - lastAppendTimestamps[index];
                console.log(`Time since last append for stream ${streamID}: ${timeDifference} ms`);
              }
              lastAppendTimestamps[index] = currentTime;
            }
          } catch (e) {
            console.log('videoElement error = ', mediaRefs.current[index].error);
            console.log(e)
          };
        } else if (mediaSourceBuffers.current[index]) {
          updateBuffers.current[index].push(data);
          if (isLogging) {
            console.log(`Pushed to update buffer, current length of update buffer is: ${updateBuffers.current[index].length}`);
          }
          if (updateBuffers.current[index].length > 100) {
            updateBuffers.current[index] = [];
          }
        }
      }
    });


    if (initMediaSource && receiverIDs.length === 0) initCorelinkData();
  }, [initMediaSource, receiverIDs, isLogging]);

  useEffect(() => {
    setInterval(() => {
      if (controlSenderID) {
        corelink.send(controlSenderID, str2ab(JSON.stringify({ left: wheels.current.l, right: wheels.current.r })), {type: 'robot-control'})
      }
    }, 50)
  }, [controlSenderID]);

  useEffect(() => {
    const setupRxMediaBuffers = async () => {
      for (let i = 0; i < receiverIDs.length; i++) {
        if (!mediaSources.current[i] && mediaRefs.current[i]) {
          if (receiverIDs[i].streamID === videoSenderID) {
            myReceiverIndex.current = i;
          }
          mediaSources.current[i] = new MediaSource();
          mediaRefs.current[i].src = URL.createObjectURL(mediaSources.current[i]);
          mediaSources.current[i].addEventListener('sourceopen', ((index) => (event) => {
            if (event.currentTarget.readyState === 'open' && !mediaSourceBuffers.current[index]) {
              if (receiverIDs[index].type === 'browser-audio') {
                mediaSourceBuffers.current[index] = event.currentTarget.addSourceBuffer('audio/webm;codecs=opus');
              } else {
                mediaSourceBuffers.current[index] = event.currentTarget.addSourceBuffer('video/webm;codecs=vp9');
              }
              updateBuffers.current[index] = [];
              mediaSourceBuffers.current[index].addEventListener('updateend', () => {
                // Space reserved for future use
              });
            }
          })(i));
        }
      }

      corelink.on('stale', (msg) => {
        for (let i = 0; i < receiverIDs.length; i++) {
          if (receiverIDs[i].streamID === msg.streamID
            && (receiverIDs[i].type === 'browser-video' || receiverIDs[i].type === 'browser-audio')) {
            if (mediaSources.current[i] && mediaSources.current[i].readyState === 'open') {
              mediaSources.current[i].removeSourceBuffer(mediaSourceBuffers.current[i]);
            }
            mediaSources.current.splice(i, 1);
            mediaRefs.current.splice(i, 1);
            mediaSourceBuffers.current.splice(i, 1);
            updateBuffers.current.splice(i, 1);
          }
        }
        setReceiverIDs(receiverIDs.filter((obj) => {
          return obj.streamID !== msg.streamID;
        }));
      });
    }

    if (receiverIDs.length > 0 && initMediaSource) setupRxMediaBuffers();
  }, [receiverIDs, initMediaSource])

  // state that tracks all keys that are currently pressed
  const keys = useRef([])

  useEffect(() => {
    const a = window.addEventListener("keydown", (e) => {
      if (keys.current.includes(e.code)) return;
      keys.current = [...keys.current, e.code];
    })
    const b = window.addEventListener("keyup", (e) => {
      keys.current = keys.current.filter((v) => v !== e.code);
    })

    return () => {
      window.removeEventListener(a, b);
    }
  }, [])

  const input = useRef({l: 0,r: 0}); // wasd input; the target speed
  const wheels = useRef({l: 0, r: 0}); // the "actual speed"
  const [displayWheels, setDisplayWheels] = useState({l: 0, r:0})
  const displayWheelsRef = useRef({l: 0, r: 0});

  const joystickInput = useRef({x:0, y:0}) // Keeps track of pos of the joystick component (-1 to 1)
  const [displayInput, setDisplayInput] = useState({x: 0, y: 0})
  const displayInputRef = useRef({l: 0, r: 0});


  // When the component mounts, create an interval
  // This interval updates the input
  useEffect(() => {
    const i = setInterval(() => {
        const SPEED_MULT = 700
        const SLOWDOWN_RATE = 0.35

        let forwardMotion = 0
        let turningMotion = 0 // positive --> clockwise

        if (joystickInput.current.x || joystickInput.current.y) {
          // if we're using the joystick
          forwardMotion = joystickInput.current.y;
          turningMotion = joystickInput.current.x;
        } else {
          // ostherwise, if we're using the keyboard
          const TURN_MULTIPLIER = 0.7
          if (keys.current.includes("ArrowUp") || keys.current.includes("KeyW")) { forwardMotion += 1; }
          if (keys.current.includes("ArrowLeft") || keys.current.includes("KeyA")) { turningMotion -= TURN_MULTIPLIER; }
          if (keys.current.includes("ArrowDown") || keys.current.includes("KeyS")) { forwardMotion -= 1; }
          if (keys.current.includes("ArrowRight") || keys.current.includes("KeyD")) { turningMotion += TURN_MULTIPLIER; }

          // scale forward motion down based on turning
          forwardMotion *= 1 / (1 + Math.abs(turningMotion) * 0.7);
        }

        // now compute wheel speeds from forward/turning motion
        input.current.l = SPEED_MULT * (forwardMotion + turningMotion)
        input.current.r = SPEED_MULT * (forwardMotion - turningMotion)

        // actual speed goes SLOWDOWN_RATE towards the target speed
        wheels.current.l = wheels.current.l + SLOWDOWN_RATE * (input.current.l - wheels.current.l)
        wheels.current.r = wheels.current.r + SLOWDOWN_RATE * (input.current.r - wheels.current.r)
        if (Math.abs(wheels.current.l) < 4) wheels.current.l = 0
        if (Math.abs(wheels.current.r) < 4) wheels.current.r = 0

        /* setDisplayWheels({
          ...wheels.current
        }) */

    }, 50)

    // on unmount, make sure to get clean up the interval
    return () => {
      clearInterval(i)
    }
  }, [])


  async function run() {
    if (!initMediaSource) {
      setInitMediaSource(true);
    }
  }

  // event --> IJoystickUpdateEvent
  const handleMove = (event) => {
    joystickInput.current.x = event.x;
    joystickInput.current.y = event.y;
  };
  const handleStop = (event) => {
    joystickInput.current.x = 0;
    joystickInput.current.y = 0;
  };
  const handleStart = (event) => {
    joystickInput.current.x = event.x;
    joystickInput.current.y = event.y;
  };

  const addToRefs = el => {
    if (el && mediaRefs.current && !mediaRefs.current.includes(el)) {
      mediaRefs.current.push(el);
    }
  };

  const renderMediaComponent = (streamID, i) => {
    if (receiverIDs[i].type === 'browser-video') {
      return <Grid item xs={4}>
        <video width="400px" ref={addToRefs} autoPlay muted></video>
      </Grid>
    } else if (receiverIDs[i].type === 'browser-audio') {
      return <>
        <audio controls hidden autoPlay ref={addToRefs}></audio>
      </>
    } else {
      return <>
        <video width="0px" height="0px" ref={addToRefs}></video>
      </>
    }
  }

  return (
    <Box
      height="100vh"
    >
    <div className='maindiv'>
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
          </Grid>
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
          <Snackbar
              anchorOrigin={{vertical: 'bottom', horizontal: 'center'}}
              open={isSnackbarOpen}
              autoHideDuration={3000}
              onClose={handleSnackbarClose}
              message={snackbarMessage}
          />
        </Grid>
      </Grid>
    </Box>
    </Box>
  );
};