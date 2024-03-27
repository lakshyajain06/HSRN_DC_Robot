import './App.css';
import corelink from "./corelink.lib"
import {useState, useEffect, useRef} from 'react';
import React from 'react';
import { Joystick } from 'react-joystick-component';
import RxVideoStream from './components/RxVideoStream.js';

function str2ab(str) {
  const buf = new window.ArrayBuffer(str.length);
  const bufView = new window.Uint8Array(buf);
  for (let i = 0; i < str.length; i+=1) {
    bufView[i] = str.charCodeAt(i);
  }
  return buf;
}

function App() {
  const [initMediaSource, setInitMediaSource] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [receiverIDs, setReceiverIDs] = useState([]);

  const [videoSenderID, setVideoSenderID] = useState(null);
  const [controlSenderID, setControlSenderID] = useState(null);

  const mediaSource = useRef();
  const sourceBuffer = useRef([]);
  const updateBuffer = useRef([]);
  const videoElement = useRef(null);
  const videoSourceBuffers = useRef([]);
  const mediaSources = useRef([]);
  const videoRefs = useRef([]);
  const updateBuffers = useRef([]);
  const mediaRecorder = useRef(null);


  const rxVideoBuffers = useRef([]);
  const videoElementApp = useRef(null);
  const videoComponentRefs = useRef([]);

  useEffect(() => {
    if (!initMediaSource) {
      mediaSource.current = new MediaSource();
      videoElement.current.src = URL.createObjectURL(mediaSource.current);
      mediaSource.current.addEventListener('sourceopen', run);
    }
  });

  useEffect(() => {
    const initCorelinkData = async() => {
      await corelink.createSender({
        workspace: "Holodeck", protocol: "ws", type: "robotControl"
      }).then(streamID => setControlSenderID(streamID)).catch(e => console.log(e));

      await corelink.createSender({
        workspace: "Holodeck", type: "browser-video",
      }).then(streamID => setVideoSenderID(streamID)).catch(e => console.log(e));

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: true,
      });

      mediaRecorder.current = new MediaRecorder(stream, {
        videoBitsPerSecond: 100000,
        mimeType: 'video/webm;codecs=vp9',
      });

      mediaRecorder.current.ondataavailable = (data) => {
        data.data.arrayBuffer().then((buffer) => {
          if (!sourceBuffer.current.updating && updateBuffer.current.length === 0) {
            console.log('buffer = ', buffer);
            try {
              sourceBuffer.current.appendBuffer(buffer);
            } catch (e) {
              console.log(e);
            }
          } else {
            updateBuffer.current.push(buffer);
          }
          // corelink.send(videoSenderID, buffer);
        });
      }

      await corelink.createReceiver({
        workspace: "Holodeck", type: 'browser-video', echo: true, alert: true,
      }).then(streamIDs => setReceiverIDs(streamIDs)).catch(e => console.log(e));
    }

    corelink.on('receiver', async (data) => {
      await corelink.subscribe({ streamIDs: [data.streamIDs]}).catch(e => console.log(e));
    });

    corelink.on('sender', async (data) => {
      if (mediaRecorder.current) {
        mediaRecorder.current.stop();
        mediaRecorder.current.start(50);
      }
    });

    if (authenticated) initCorelinkData();
  }, [authenticated]);



  useEffect(() => {
    const initCorelinkControl = async () => {
      try {
        corelink.connect(
          {
            username: 'Testuser',
            password: 'Testpassword',
          },
          {
            ControlPort: 20012,
            ControlIP: 'corelink.hpc.nyu.edu',
          }
        ).then(() => setAuthenticated(true));
      } catch (e) {};
    }

    if (initMediaSource && !authenticated) initCorelinkControl();
  }, [initMediaSource]);

  useEffect(() => {
    const setupRxVideoBuffer = () => {
      for (let i = 0; i < receiverIDs.length; i++) {
        mediaSources.current[i] = new MediaSource();
        videoRefs.current[i].src = URL.createObjectURL(mediaSources.current[i]);
        mediaSources.current[i].addEventListener('sourceopen', (param) => {
          let index;
          for (let i = 0; i < receiverIDs.length; i++) {
            if (mediaSources.current[i] === param.currentTarget) index = i;
          }
          videoSourceBuffers.current[index] = param.currentTarget.addSourceBuffer('video/webm;codecs=vp9');
          updateBuffers.current[index] = [];
          videoSourceBuffers.current[index].addEventListener('updateend', () => {
            if (updateBuffers.current[index].length > 0) {
              videoSourceBuffers.current[index].appendBuffer(updateBuffers.current[index].shift());
            }
          });
        });
      }

      corelink.on('data', (streamID, data) => {
        // console.log('streamID = ', streamID);
        const index = receiverIDs.findIndex(x => x.streamID === streamID);
        if (videoSourceBuffers.current[index]
          && !videoSourceBuffers.current[index].updating
          && updateBuffers.current[index].length === 0) {
          try {
            videoSourceBuffers.current[index].appendBuffer(data);
          } catch (e) {
            console.log(e);
          }
        } else {
          if (videoSourceBuffers.current[index]) {
            // rxVideoBuffers.current[streamID].push(data);
            updateBuffers.current[index].push(data);
          }
        }
      });
      // videoComponentRefs.current = videoComponentRefs.current.slice(0, receiverIDs.length);
    }

    if (receiverIDs.length > 0 && initMediaSource) setupRxVideoBuffer();
  }, [receiverIDs]);

  const addToRefs = el => {
    if (el && videoRefs.current && !videoRefs.current.includes(el)) {
      videoRefs.current.push(el);
    }
  };

  const renderVideoComponent = (streamID, i) => {
    return <>
      {streamID}
      <video ref={addToRefs} autoPlay muted></video>
    </>
  }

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

  const joystickInput = useRef({x:0, y:0}) // Keeps track of pos of the joystick component (-1 to 1)
  const [displayInput, setDisplayInput] = useState({x: 0, y: 0})


  useEffect(() => {
    const i = setInterval(() => {
        const SPEED_MULT = 700
        const SLOWDOWN_RATE = 0.35

        let forwardMotion = 0
        let turningMotion = 0 // positive --> clockwise

        if (joystickInput.current.x || joystickInput.current.y) {
          forwardMotion = joystickInput.current.y;
          turningMotion = joystickInput.current.x;
        } else {
          const TURN_MULTIPLIER = 0.7
          if (keys.current.includes("ArrowUp") || keys.current.includes("KeyW")) { forwardMotion += 1; }
          if (keys.current.includes("ArrowLeft") || keys.current.includes("KeyA")) { turningMotion -= TURN_MULTIPLIER; }
          if (keys.current.includes("ArrowDown") || keys.current.includes("KeyS")) { forwardMotion -= 1; }
          if (keys.current.includes("ArrowRight") || keys.current.includes("KeyD")) { turningMotion += TURN_MULTIPLIER; }

          forwardMotion *= 1 / (1 + Math.abs(turningMotion) * 0.7);
        }

        input.current.l = SPEED_MULT * (forwardMotion + turningMotion)
        input.current.r = SPEED_MULT * (forwardMotion - turningMotion)

        setDisplayInput({
          y: forwardMotion,
          x: turningMotion
        })

        wheels.current.l = wheels.current.l + SLOWDOWN_RATE * (input.current.l - wheels.current.l)
        wheels.current.r = wheels.current.r + SLOWDOWN_RATE * (input.current.r - wheels.current.r)
        if (Math.abs(wheels.current.l) < 4) wheels.current.l = 0
        if (Math.abs(wheels.current.r) < 4) wheels.current.r = 0

        setDisplayWheels({
          ...wheels.current
        })

    }, 50)

    return () => {
      clearInterval(i)
    }
  }, [])

  const run = async () => {
    setInitMediaSource(true);
    sourceBuffer.current = mediaSource.current.addSourceBuffer('video/webm;codecs=vp9');

    sourceBuffer.current.addEventListener('updateend', () => {
      if (updateBuffer.current.length > 0) {
        sourceBuffer.current.appendBuffer(updateBuffer.current.shift());
      }
    });

    setInterval(() => {
      console.log('sent: ', input.current);
      corelink.send(controlSenderID, str2ab(JSON.stringify({ left: wheels.current.l, right: wheels.current.r })))
    }, 100);
  }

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

  return (
    <div className='maindiv'>
      <div id='controls'>
        <div id='dock' className='button'>Dock</div>
        <div id='undock' className='button'>Restart</div>
      </div>
      <div id='content'>
        Left Wheel Speed: {displayWheels.l.toFixed(3)}
      </div>
      <div id='content'>
        Right Wheel Speed: {displayWheels.r.toFixed(3)} <br/>
      </div>
      <div id='content'>
        Joystick X: {displayInput.x.toFixed(3)}
      </div>
      <div id='content'>
        Joystick Y: {displayInput.y.toFixed(3)}
      </div>
      <div style={{paddingLeft: 20}}>
      3 Options to control:<br/>1. Use up down, left, right keys to 
      move the robot, d to dock and s to start<br/>2. Joystick Controls: Up/Down corresponds to how much movement forward and backwards, Right/Left correspond to how much turning, <br/>3. Hold your phone 
      in landscape in front of you and tilt it left and right to turn, 
      told forward and backward to go forward or backward (not in place)<br/>
      </div>
      <div className="controller-container" style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: 40,
      }}>

        <Joystick
          start={handleStart}
          move={handleMove}
          stop={handleStop}
          pos={displayInput}
          size={250}
        />
      </div>

      <video ref={videoElement} id="video" autoPlay muted></video>
      {receiverIDs.length > 0 ?
        <>{receiverIDs.map((obj, i) => {
          return(
            renderVideoComponent(obj.streamID, i)
          )
        })}</>
      :
        <></>
      }
    </div>
  );
}

export default App;
