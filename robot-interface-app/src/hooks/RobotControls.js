import React, {useState, useEffect, useRef, useCallback} from 'react';
import corelink from "../corelink.lib"

import {useMeeting} from '../contexts/MeetingContext';

const useRobotControls = () => {
  const {controlSenderID} = useMeeting();

  const input = useRef({l: 0,r: 0}); // wasd input; the target speed
  const wheels = useRef({l: 0, r: 0}); // the "actual speed"
  const [displayWheels, setDisplayWheels] = useState({l: 0, r:0})
  const displayWheelsRef = useRef({l: 0, r: 0});

  const joystickInput = useRef({x:0, y:0}) // Keeps track of pos of the joystick component (-1 to 1)
  const [displayInput, setDisplayInput] = useState({x: 0, y: 0})
  const displayInputRef = useRef({l: 0, r: 0});

  // const sliderInput = useRef({ 1: 50, 2: 50, 3: 50, 4: 50 , 5:50});
  const sliderValues = useRef({});

  // state that tracks all keys that are currently pressed
  const keys = useRef([])
  
  useEffect(() => {
    const i = setInterval(() => {
      if (controlSenderID) {
        corelink.send(controlSenderID, str2ab(JSON.stringify({ left: wheels.current.l, right: wheels.current.r })), { type: 'robot-control' });
      }
    }, 50);

    return () => clearInterval(i);
  }, [controlSenderID]);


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
  const handleSliderChange = (sliderId, value) => {
    sliderValues.current[sliderId] = value;
  };
  useEffect(() =>{
    const interval = setInterval(() => {
      if (controlSenderID) {
        Object.entries(sliderValues.current).forEach(([sliderId, value]) => {
        console.log(sliderId, " ", value);
        corelink.send(controlSenderID, str2ab(JSON.stringify({controlType: "motor", id: sliderId, pos: value})), { type: 'robot-control' });
        });
      }
    },50);
    return () => clearInterval(interval);
  },[controlSenderID]);

  // const handleSliderChange = (sliderId, value) => { 
  //   if (controlSenderID) {
  //     console.log(sliderId, " ", value);
  //     corelink.send(controlSenderID, str2ab(JSON.stringify({controlType: "motor", id: sliderId, pos: value})), { type: 'robot-control' });
  //   }
  // };

  return {
    handleStart, handleMove, handleStop, handleSliderChange,
    displayInput
  };
}

function str2ab(str) {
    const buf = new window.ArrayBuffer(str.length) // 2 bytes for each char
    const bufView = new window.Uint8Array(buf)
    for (let i = 0; i < str.length; i += 1) {
      bufView[i] = str.charCodeAt(i)
    }
    return buf
}
  

export default useRobotControls;