import React from 'react';
import corelink from "../corelink.lib"
import {useState, useEffect, useRef} from 'react';
import { Joystick } from 'react-joystick-component';



// const options = { frequency: 1, referenceFrame: 'device' };

// const sensor = new window.RelativeOrientationSensor(options);

// function quat2euler(quat) {

//   const q0 = quat[0];
//   const q1 = quat[1];
//   const q2 = quat[2];
//   const q3 = quat[3];

//   const Rx = Math.atan2(2 * (q0 * q1 + q2 * q3), 1 - (2 * (q1 * q1 + q2 * q2)));
//   const Ry = Math.asin(2 * (q0 * q2 - q3 * q1));
//   const Rz = Math.atan2(2 * (q0 * q3 + q1 * q2), 1 - (2  * (q2 * q2 + q3 * q3)));

//   const euler = [Math.round(Rx * (180 / Math.PI)), Math.round(Ry * (180 / Math.PI)), Math.round(Rz * (180 / Math.PI))];

//   return(euler);
// };

// helper function to convert buffer to string
// function ab2str(buf) {
//   return String.fromCharCode.apply(null, new window.Uint8Array(buf))
// }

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
  let mediaSource;
  const workspace = 'Holodeck'
  const protocol = 'udp'
  const config = { username: 'Testuser', password: 'Testpassword', host:'corelink.hpc.nyu.edu', port: 20012 }
  // const datatype = ['robot']
  const typeSender = 'robotControl'
  const typeRecevier = ['robotVideo']

  useEffect(() => {
    console.log(corelink)
    const video = document.getElementById('video');
    mediaSource = new MediaSource();
    console.log(video);
    video.src = URL.createObjectURL(mediaSource);
    console.log(video.src);
    console.log("WORKSPACES: ", connection.workspaces);

    // // Load the external script
    // Kinda wonky, better to just use a local copy 
    // const script = document.createElement('script');
    // script.src = 'https://corelink.hpc.nyu.edu/client/browser/corelink.browser.lib.js';
    // script.async = true;
    // script.onload = () => {
    //   // Script has loaded, now you can use corelink
    //   console.log(corelink);
    // };
    // document.body.appendChild(script);

    mediaSource.addEventListener('sourceopen', run)

    // // Cleanup function to remove the script element when the component unmounts
    // return () => {
    //   document.body.removeChild(script);
    // };

  }, []);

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
  
  const joystickInput = useRef({x:0, y:0}) // Keeps track of pos of the joystick component (-1 to 1)
  const [displayInput, setDisplayInput] = useState({x: 0, y: 0})
  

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

        // also set the displayInput
        setDisplayInput({
          y: forwardMotion,
          x: turningMotion
        })

        // actual speed goes SLOWDOWN_RATE towards the target speed
        wheels.current.l = wheels.current.l + SLOWDOWN_RATE * (input.current.l - wheels.current.l)
        wheels.current.r = wheels.current.r + SLOWDOWN_RATE * (input.current.r - wheels.current.r)
        if (Math.abs(wheels.current.l) < 4) wheels.current.l = 0
        if (Math.abs(wheels.current.r) < 4) wheels.current.r = 0

        
        setDisplayWheels({
          ...wheels.current
        })

    }, 50)

    // on unmount, make sure to get clean up the interval
    return () => {
      clearInterval(i)
    }
  }, [])


  async function run() {
    let sourceBuffer = mediaSource.addSourceBuffer('video/webm;codecs=vp9')
    await corelink.connect({ username: config.username, password: config.password }, { ControlIP: config.host, ControlPort: config.port }).catch((e) => console.log(e))

    const sender = await corelink.createSender({
        workspace, protocol, type: typeSender,
    }).catch((e) => console.log(e))

    await corelink.createReceiver({
      workspace, protocol, type: typeRecevier, echo: true, alert: true,
    }).catch((err) => { console.log(err) })

    corelink.on('receiver', async (data) => {
        await corelink.subscribe({ streamIDs: [data.streamID] }).catch((err) => { console.log(err) })
    })

    corelink.on('data', (streamID, data) => { sourceBuffer.appendBuffer(data) })

    setInterval(() => {
      console.log("sent:", input.current)
      corelink.send(sender, str2ab(JSON.stringify({ left: wheels.current.l, right: wheels.current.r })))
    }, 100)
    
  // sensor.addEventListener('reading', () => {
  //   const euler = quat2euler(sensor.quaternion)
  //   let xAxis = Math.abs(euler[1])
  //   let speed = 0
  //   if(xAxis<10) speed = 400
  //   if (xAxis >=10 && xAxis <=40) speed = Math.round(-13.333333 * xAxis + 533.333333)
  //   if (xAxis >40 && xAxis <50) speed = 0
  //   if (xAxis >=50 && xAxis <=80) speed = Math.round(- 13.333333 * xAxis + 666.66666666)
  //   if (xAxis >80) xAxis = -400
    
  //   speed = speed.toFixed(2)
    
  //   content.innerHTML =`Sensor:<br>${euler[0]}<br>${euler[1]}<br>${euler[2]}<br> ${xAxis}<br>Speed: ${speed}`
  //   window.corelink.send(sender, str2ab(JSON.stringify({ speed, speed })))

    
  //   // model is a Three.js object instantiated elsewhere.
  //   //model.quaternion.fromArray(sensor.quaternion).inverse();
  // });

  // sensor.addEventListener('error', error => {
  //   if (error.name == 'NotReadableError') {
  //     console.log("Sensor is not available.");
  //   }
  // });

  // sensor.start();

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
      <video id="video" autoPlay muted></video>
    </div>
  );
};