import React from 'react';
import corelink from "../corelink.lib"
import {useState, useEffect, useRef} from 'react';
import { Joystick } from 'react-joystick-component';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import KeyboardVoiceIcon from '@mui/icons-material/KeyboardVoice';
import MicOffIcon from '@mui/icons-material/MicOff';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';

// helper function to convert string to buffer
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

  

  // Media Data Structures
  const [initMediaSource, setInitMediaSource] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [videoSenderID, setVideoSenderID] = useState(null);
  const [receiverIDs, setReceiverIDs] = useState([]);
  const mediaSource = useRef();
  const sourceBuffer = useRef([]);
  const videoElement = useRef(null);
  const mediaSourceBuffers = useRef([]);
  const mediaSources = useRef([]);
  const updateBuffers = useRef([]);
  const mediaRecorder = useRef(null);
  const audioMediaRecorder = useRef(null);
  const [audioSenderID, setAudioSenderID] = useState(null);
  const [controlSenderID, setControlSenderID] = useState(null);
  const mediaRefs = useRef([]);
  // --

  window.addEventListener("beforeunload", (ev) =>
  {
    ev.preventDefault();
    for (let i = 0; i < receiverIDs.length; i++) {
      mediaSources.current[i].removeSourceBuffer(mediaSourceBuffers.current[i]);
    }

    corelink.disconnect({types: 'browser-video'});
    corelink.disconnect({types: 'robotControl'});
    corelink.disconnect({workspaces: 'Holodeck'});
    corelink.disconnect({workspaces: 'test-robot', types: 'robotControl'});
    corelink.disconnect({types: 'browser-video', workspaces: 'test-robot'});
    corelink.disconnect({types: 'browser-audio', workspaces: 'test-robot'});
    return ev.returnValue = 'Are you sure you want to close?';
  });

  useEffect(() => {
    // const video = document.getElementById('video');
    // mediaSource = new MediaSource();
    // console.log(video);
    // video.src = URL.createObjectURL(mediaSource);
    // console.log(video.src);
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

      const controlID = await corelink.createSender({
        workspace: 'test-robot', protocol: 'ws', type: 'robotControl',
      }).then((id) => setControlSenderID(id)).catch(e => console.log(e));

      await corelink.createSender({
        workspace: 'test-robot', protocol: 'ws', type: 'browser-audio',
      }).then((id) => setAudioSenderID(id)).catch(e => console.log(e));

      await corelink.createReceiver({
        workspace: "test-robot", protocol: "ws", echo: true, alert: true,
      }).then(streamIDs => setReceiverIDs(streamIDs)).catch(e => console.log(e));

      // await corelink.addWorkspace("test-robot");
    }

    corelink.on('receiver', async (data) => {
      const newStreams = await corelink.listStreams({workspaces: ['test-robot']});

      for (let i = 0; i < newStreams.senderList.length; i++) {

          // if (newStreams.senderList[i].from === 'Testuser') continue;

          if (newStreams.senderList[i] && newStreams.senderList[i].type === 'browser-video' || newStreams.senderList[i].type === 'browser-audio') {
            let found = false;
            for (let j = 0; j < receiverIDs.length; j++) {
              if (receiverIDs[j].streamID === newStreams.senderList[i].streamID) {
                found = true;
              }
            }
            // console.log('CURRENT RECEIVER IDS = ', receiverIDs);
            // console.log('newStreams = ', newStreams);
            if (!found && (newStreams.senderList[i] != videoSenderID)) 
            // While checking if the streamID has not already been subscribed to, also check that it is NOT videoSenderID (the ID of local video)
            {
              await corelink.subscribe({ streamIDs: [newStreams.senderList[i].streamID]}).catch(e => console.log(e));
              setReceiverIDs([
                ...receiverIDs,
                newStreams.senderList[i]
              ])
            }
          }
        }
    });

    corelink.on('sender', async (data) => {
      if (mediaRecorder.current) {
        mediaRecorder.current.stop();
        mediaRecorder.current.start(1000);
      }
      if (audioMediaRecorder.current) {
        audioMediaRecorder.current.stop();
        audioMediaRecorder.current.start(10);
      }
    });

    corelink.on('data', (streamID, data, header) => {
      // console.log('header = ', header);
      // console.log('DATA streamID = ', streamID);
      if (header.type === 'video' || header.type === 'audio') {
        const index = receiverIDs.findIndex(x => x.streamID === streamID);
        console.log('receiverIDs = ', receiverIDs);
        if (mediaSourceBuffers.current[index]
            && !mediaSourceBuffers.current[index].updating
            && updateBuffers.current[index].length === 0
            && mediaSources.current[index].readyState === 'open'
        ) {
          try {
            mediaSourceBuffers.current[index].appendBuffer(data);
          } catch (e) {
            console.log('videoElement error = ', mediaRefs.current[index].error);
            console.log(e)
          };
        } else if (mediaSourceBuffers.current[index]) {
          updateBuffers.current[index].push(data);
        }
      }
    });


    if (initMediaSource && receiverIDs.length === 0) initCorelinkData();
  }, [initMediaSource, receiverIDs]);

  useEffect(() => {
    setInterval(() => {
      if (controlSenderID) {
        // console.log('controlSenderID = ', controlSenderID);
        corelink.send(controlSenderID, str2ab(JSON.stringify({ left: wheels.current.l, right: wheels.current.r })), {type: 'robot-control'})
      }
    }, 50)
  }, [controlSenderID]);

  useEffect(() => {
    const initVideoStreamRecorder = async () => {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30, max: 30 },
        },
        audio: false,
      });
    
      // Smooth Local Playback
      if (videoElement.current) {
        videoElement.current.srcObject = stream;  // Assign stream to <video> element
        videoElement.current.onloadedmetadata = () => {
          videoElement.current.play();  // Ensure video starts playing
        };
      }
      /*
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: true,
      });
      */

      mediaRecorder.current = new MediaRecorder(stream, {
        videoBitsPerSecond: 50000,
        mimeType: 'video/webm;codecs=vp9',
      });

      // Assign the local video stream to the video element
      
    /*
    if (videoElement.current) {
      videoElement.current.srcObject = stream;
    }  
    */  

      mediaRecorder.current.ondataavailable = (data) => {
        data.data.arrayBuffer().then((buffer) => {
          corelink.send(videoSenderID, buffer, {type: 'video'});
        });
      }
      mediaRecorder.current.stop();
      mediaRecorder.current.start(1000);
    }

    const initAudioStreamRecorder = async() => {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });

      audioMediaRecorder.current = new MediaRecorder(stream, {
        audioBitsPerSecond: 128000,
        mimeType: 'audio/webm',
      });

      audioMediaRecorder.current.ondataavailable = (data) => {
        data.data.arrayBuffer().then((buffer) => {
          corelink.send(audioSenderID, buffer, {type: 'audio'});
        });
      }

      audioMediaRecorder.current.start(10);
      for (let i = 0; i < receiverIDs.length; i++) {
        if (receiverIDs[i].type === 'browser-audio') {
          mediaRefs.current[i].play();
        }
      }
    }

    if (videoSenderID !== null && audioSenderID !== null) {
      initVideoStreamRecorder();
      initAudioStreamRecorder();
    }
  }, [audioSenderID]);

  useEffect(() => {
    const setupRxMediaBuffers = async () => {
      for (let i = 0; i < receiverIDs.length; i++) {
        if (!mediaSources.current[i] && mediaRefs.current[i]) {
          mediaSources.current[i] = new MediaSource();
          mediaRefs.current[i].src = URL.createObjectURL(mediaSources.current[i]);
          mediaSources.current[i].addEventListener('sourceopen', (param) => {
            let index;
            for (let i = 0; i < receiverIDs.length; i++) {
              if (mediaSources.current[i] === param.currentTarget) index = i;
            }
            if (param.currentTarget.readyState === 'open' && !mediaSourceBuffers.current[index]){
              if (receiverIDs[i].type === 'browser-audio') {
                mediaSourceBuffers.current[index] = param.currentTarget.addSourceBuffer('audio/webm;codecs=opus');
              } else {
                mediaSourceBuffers.current[index] = param.currentTarget.addSourceBuffer('video/webm;codecs=vp9');
              }
              updateBuffers.current[index] = [];
              mediaSourceBuffers.current[index].addEventListener('updateend', () => {
                // console.log('UPDATEEND');
                // Space reserved for future use
              });
            }
          });
        }
      }

      corelink.on('stale', (msg) => {
        console.log('stale: MSG = ', msg);
        console.log('mediaSourceBuffers = ', mediaSourceBuffers);
        for (let i = 0; i < receiverIDs.length; i++) {
          if (receiverIDs[i].streamID === msg.streamID
            && (receiverIDs[i].type === 'browser-video' || receiverIDs[i].type === 'browser-audio')) {
            console.log('stale: mediaSources ', i, ' = ', mediaSources.current[i]);
            console.log('stale: mediaSourceBuffer ', i, ' = ', mediaSourceBuffers.current[i]);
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
  }, [receiverIDs])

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

    /* let sourceBuffer = mediaSource.addSourceBuffer('video/webm;codecs=vp9')
    await corelink.connect({ username: config.username, password: config.password }, { ControlIP: config.host, ControlPort: config.port }).catch((e) => console.log(e))
    */
    /* const sender = await corelink.createSender({
        workspace, protocol, type: typeSender,
    }).catch((e) => console.log(e))

    await corelink.createReceiver({
      workspace, protocol, type: typeRecevier, echo: true, alert: true,
    }).catch((err) => { console.log(err) })

    corelink.on('receiver', async (data) => {
        await corelink.subscribe({ streamIDs: [data.streamID] }).catch((err) => { console.log(err) })
    })

    corelink.on('data', (streamID, data) => { sourceBuffer.appendBuffer(data) }) */

    /* setInterval(() => {
      console.log("sent:", input.current)
      corelink.send(sender, str2ab(JSON.stringify({ left: wheels.current.l, right: wheels.current.r })))
    }, 100) */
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
              <KeyboardVoiceIcon />
            </Grid>
            <Grid item>
              <VideocamIcon />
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
        </Grid>
      </Grid>
    </Box>
    </Box>
  );
};