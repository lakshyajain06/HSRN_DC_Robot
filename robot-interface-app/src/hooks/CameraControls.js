import React, {useState, useEffect, useRef, useCallback} from 'react';
import corelink from "../corelink.lib"
import {startPos, maxContraints, minContraints} from '../constants/motor_const';
import {useMeeting} from '../contexts/MeetingContext';

const useCamControls = () => {
    const {controlSenderID} = useMeeting();

    const prevInput = useRef({x: 0, y: 0});
    const input = useRef({x: 0, y: 0});
    const joystickInput = useRef({x:0, y:0}); // Keeps track of pos of the joystick component (-1 to 1)
    const [displayCamInput, setDisplayInput] = useState({x: 0, y: 0});

    // event --> IJoystickUpdateEvent
    const handleCamMove = (event) => {
        joystickInput.current.x = event.x;
        joystickInput.current.y = event.y;
    };
    const handleCamStop = (event) => {
        joystickInput.current.x = 0;
        joystickInput.current.y = 0;
    };
    const handleCamStart = (event) => {
        joystickInput.current.x = event.x;
        joystickInput.current.y = event.y;
    };

    useEffect(() =>{
        const interval = setInterval(() => {

            if (joystickInput.current.x || joystickInput.current.y) {
                input.current.y = joystickInput.current.y;
                input.current.x = joystickInput.current.x;
            }

            if (controlSenderID) {
                if (!(prevInput.current.x === 0 && input.current.x === 0 && prevInput.current.y === 0 && input.current.y === 0)) {
                    prevInput.current.x = input.current.x;
                    prevInput.current.y = input.current.y;
                    console.log("Sending Cam: ", input.current.x, " ",input.current.y);
                    corelink.send(controlSenderID, str2ab(JSON.stringify({ controlType: "cam" , x: input.current.x, y: input.current.y })), { type: 'robot-control' });
                    input.current.x = 0;
                    input.current.y = 0;
                }
            }
        }, 50);
        return () => clearInterval(interval);
    },[controlSenderID]);

    return {
        handleCamStart, handleCamMove, handleCamStop, displayCamInput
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

export default useCamControls;

