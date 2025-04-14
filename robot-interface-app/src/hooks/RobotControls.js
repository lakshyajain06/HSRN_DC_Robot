import React, {useState, useEffect, useRef, useCallback} from 'react';
import corelink from "../corelink.lib"

import {useMeeting} from '../contexts/MeetingContext';

const useRobotControls = () => {
  const {controlSenderID} = useMeeting();


  const prevInput = useRef({x: 0, y: 0});
  const input = useRef({x: 0, y: 0});

  const joystickInput = useRef({x:0, y:0}) // Keeps track of pos of the joystick component (-1 to 1)
  const [displayInput, setDisplayInput] = useState({x: 0, y: 0})

  // const sliderInput = useRef({ 1: 50, 2: 50, 3: 50, 4: 50 , 5:50});
  const sliderValues = useRef({});

  // state that tracks all keys that are currently pressed
  const keys = useRef([])
  
  useEffect(() => {
    const i = setInterval(() => {
      if (controlSenderID) {
        if (!(prevInput.current.x === 0 && input.current.x === 0 && prevInput.current.y === 0 && input.current.y === 0)) {
          prevInput.current.x = input.current.x;
          prevInput.current.y = input.current.y;
          console.log("Sending: ", input.current.x, " ",input.current.y);
          corelink.send(controlSenderID, str2ab(JSON.stringify({ controlType: "nav" , x: input.current.x, y: input.current.y })), { type: 'robot-control' });
        }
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

      if (joystickInput.current.x || joystickInput.current.y) {
        // if we're using the joystick
        input.current.y = joystickInput.current.y;
        input.current.x = joystickInput.current.x;
      } 
      else {
        // otherwise, if we're using the keyboard
        if (keys.current.includes("ArrowUp") || keys.current.includes("KeyW")) { input.current.y = 1; }
        else if (keys.current.includes("ArrowDown") || keys.current.includes("KeyS")) { input.current.y = -1; }
        else { input.current.y = 0; }

        if (keys.current.includes("ArrowLeft") || keys.current.includes("KeyA")) { input.current.x = -1; }
        else if (keys.current.includes("ArrowRight") || keys.current.includes("KeyD")) { input.current.x = 1; }
        else { input.current.x = 0; }

      }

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