import { useEffect, useRef } from 'react';
import corelink from '../corelink.lib';

import { useMeeting } from '../contexts/MeetingContext';
import useCanvas from '../hooks/Canvas';
import useUnloadCorelink from '../hooks/Unload';
import {
  AUDIO_TYPE,
  VIDEO_TYPE,
  ROBOT_CONTROL_TYPE,
  THERMAL_VIDEO_TYPE,
  VIDEO_W,
  VIDEO_H,
} from '../constants/corelink_const';

const useCorelink = ({
  user,
  workspace,
  audioNode,
  canvasListRef,
  contextListRef,
  statusListRef,
  isStreaming,
}) => {
  corelink.setDebug(true);

  const {
    videoSenderID,
    setVideoSenderID,
    audioSenderID,
    setAudioSenderID,
    controlSenderID,
    setControlSenderID,
    videoStreamList,
    setVideoStreamList,
    audioStreamList,
    setAudioStreamList,
    thermalVideoStreamList,
    setThermalVideoStreamList,
  } = useMeeting();

  const { setNameCanvasB } = useCanvas();

  const videoStreamListRef = useRef(videoStreamList);
  const audioStreamListRef = useRef(audioStreamList);
  const thermalVideoStreamListRef = useRef(thermalVideoStreamList);
  const startedInit = useRef(false);

  useEffect(() => {
    videoStreamListRef.current = videoStreamList;
    audioStreamListRef.current = audioStreamList;
    thermalVideoStreamListRef.current = thermalVideoStreamList;
  }, [videoStreamList, audioStreamList, thermalVideoStreamList]);


  const audio_sender_type = `${AUDIO_TYPE}`;
  const video_sender_type = `${VIDEO_TYPE}`;
  const thermal_video_sender_type = `${THERMAL_VIDEO_TYPE}`;
  const robot_control_type = `${ROBOT_CONTROL_TYPE}`;

  // Helper function to match stream types (handles format variations)
  const streamTypeMatches = (receivedType, expectedType) => {
    if (!receivedType) return false;
    const receivedStr = String(receivedType);
    const expectedStr = String(expectedType);

    if (receivedStr === expectedStr) return true;
    if (receivedStr.includes(expectedStr)) return true;

    const cleanedReceived = receivedStr
      .replace(/[\[\]'\n]/g, '')
      .trim();
    const cleanedExpected = expectedStr
      .replace(/[\[\]'\n]/g, '')
      .trim();
    if (cleanedReceived === cleanedExpected) return true;

    return false;
  };

  useEffect(() => {
    const initCorelinkStreams = async () => {
      // Create senders
      try {
        const videoSenderID = await corelink.createSender({
          workspace: workspace,
          protocol: 'ws',
          type: video_sender_type,
        });
        setVideoSenderID(videoSenderID);

        const controlSenderID = await corelink.createSender({
          workspace: workspace,
          protocol: 'ws',
          type: robot_control_type,
        });
        setControlSenderID(controlSenderID);

        const audioSenderID = await corelink.createSender({
          workspace: workspace,
          protocol: 'ws',
          type: audio_sender_type,
        });
        setAudioSenderID(audioSenderID);
      } catch (e) {
        console.log(e);
      }

      // Create receiver
      try {
        console.log('Creating Receiver...');
        const response = await corelink.createReceiver({
          workspace: workspace,
          protocol: 'ws',
          echo: true,
          alert: true,
          subscribe: false,
        });

        console.log('createReceiver:', response.streamList);
        for (const stream of response.streamList) {

          const isVideoType =
            streamTypeMatches(stream.type, video_sender_type) ||
            (typeof stream.type === 'string' &&
              stream.type.includes('browser-video') &&
              !stream.type.includes('thermal'));
          const isThermalVideoType =
            streamTypeMatches(stream.type, thermal_video_sender_type) ||
            (typeof stream.type === 'string' &&
              stream.type.includes('browser-thermal-video'));
          const isAudioType = streamTypeMatches(stream.type, audio_sender_type);
          const isRobotControlType = streamTypeMatches(
            stream.type,
            robot_control_type
          );

          // Allow robot streams (Testuser) OR different users
          const isRobotStream =
            stream.user === 'Testuser' || stream.user === 'RobotController';
          const shouldProcess =
            (isVideoType || isThermalVideoType || isAudioType || isRobotControlType) &&
            (stream.user !== user || isRobotStream);

          if (shouldProcess && stream.streamID) {
            try {
              if (isVideoType) {
                console.log('[INIT] Subscribing to video stream:', stream.streamID);
                await corelink.subscribe({ streamIDs: [stream.streamID] });
                const newStream = {
                  streamID: stream.streamID,
                  type: stream.type,
                  meta: stream.meta || '',
                  user: stream.user || '',
                  apps: stream.apps || [],
                };
                setVideoStreamList((prev) => {
                  // Check if stream already exists to avoid duplicates
                  const exists = prev.some(s => s.streamID === stream.streamID);
                  if (exists) {
                    console.log('[INIT] Video stream already exists, skipping:', stream.streamID);
                    return prev;
                  }
                  console.log('[INIT] Adding video stream to list:', newStream);
                  return [...prev, newStream];
                });
              } else if (isThermalVideoType) {
                console.log(
                  '[INIT] Subscribing to initial thermal video stream:',
                  stream.streamID,
                  'type:',
                  stream.type
                );
                await corelink.subscribe({ streamIDs: [stream.streamID] });
                const newStream = {
                  streamID: stream.streamID,
                  type: stream.type,
                  meta: stream.meta || '',
                  user: stream.user || '',
                  apps: stream.apps || [],
                };
                setThermalVideoStreamList((prev) => {
                  // Check if stream already exists to avoid duplicates
                  const exists = prev.some(s => s.streamID === stream.streamID);
                  if (exists) {
                    return prev;
                  }
                  return [...prev, newStream];
                });
              } else if (isAudioType) {
                await corelink.subscribe({ streamIDs: [stream.streamID] });
                const newStream = {
                  streamID: stream.streamID,
                  type: stream.type,
                  meta: stream.meta || '',
                  user: stream.user || '',
                  apps: stream.apps || [],
                };
                setAudioStreamList((prev) => {
                  // Check if stream already exists to avoid duplicates
                  const exists = prev.some(s => s.streamID === stream.streamID);
                  if (exists) {
                    return prev;
                  }
                  return [...prev, newStream];
                });
              } else if (isRobotControlType) {
                console.log(
                  '[INIT] Subscribing to initial robot-control stream:',
                  stream.streamID,
                  'type:',
                  stream.type,
                  'from user:',
                  stream.user
                );
                await corelink.subscribe({ streamIDs: [stream.streamID] });
                console.log(
                  'Subscribed to robot-control stream:',
                  stream.streamID,
                  'from user:',
                  stream.user
                );
              }
            } catch (e) {
              console.error('Error subscribing to stream:', e);
            }
          }
        }
      } catch (e) {
        console.log(e);
      }
    };

    const initCorelinkData = async () => {
      initCorelinkStreams().then(() => {
        corelink.on('receiver', async (data) => {

          const isRobotControl = streamTypeMatches(
            data.type,
            robot_control_type
          );
          const isVideo =
            streamTypeMatches(data.type, video_sender_type) ||
            (typeof data.type === 'string' &&
              data.type.includes('browser-video') &&
              !data.type.includes('thermal'));
          const isThermalVideo =
            streamTypeMatches(data.type, thermal_video_sender_type) ||
            (typeof data.type === 'string' &&
              data.type.includes('browser-thermal-video'));
          const isAudio = streamTypeMatches(data.type, audio_sender_type);

          // Diagnostic logging
          console.log('[RECEIVER] Stream type matching results:', {
            streamID: data.streamID,
            receivedType: data.type,
            isVideo: isVideo,
            isThermalVideo: isThermalVideo,
            isAudio: isAudio,
            isRobotControl: isRobotControl,
            streamUser: data.user,
            frontendUser: user,
          });

          if (data.streamID && (isVideo || isThermalVideo || isAudio || isRobotControl)) {
            let existingStream = videoStreamListRef.current.find(
              (stream) => stream.streamID === data.streamID
            );
            if (!existingStream) {
              existingStream = thermalVideoStreamListRef.current.find(
                (stream) => stream.streamID === data.streamID
              );
            }
            if (!existingStream) {
              existingStream = audioStreamListRef.current.find(
                (stream) => stream.streamID === data.streamID
              );
            }
            if (
              !existingStream &&
              data.streamID !== videoSenderID &&
              data.streamID !== audioSenderID &&
              data.streamID !== controlSenderID
            ) {
              try {
                if (isVideo) {
                  await corelink.subscribe({ streamIDs: [data.streamID] });
                  const newStream = {
                    streamID: data.streamID,
                    type: data.type,
                    meta: data.meta || '',
                    user: data.user || '',
                    apps: data.apps || [],
                  };
                  setVideoStreamList((prev) => {
                    // Check if stream already exists to avoid duplicates
                    const exists = prev.some(s => s.streamID === data.streamID);
                    if (exists) {
                      return prev;
                    }
                    return [...prev, newStream];
                  });
                } else if (isThermalVideo) {
                  console.log(
                    '[RECEIVER] Subscribing to thermal video stream:',
                    data.streamID,
                    'type:',
                    data.type
                  );
                  await corelink.subscribe({ streamIDs: [data.streamID] });
                  console.log(
                    '[RECEIVER] Successfully subscribed to thermal video stream:',
                    data.streamID
                  );
                  const newStream = {
                    streamID: data.streamID,
                    type: data.type,
                    meta: data.meta || '',
                    user: data.user || '',
                    apps: data.apps || [],
                  };
                  setThermalVideoStreamList((prev) => {
                    // Check if stream already exists to avoid duplicates
                    const exists = prev.some(s => s.streamID === data.streamID);
                    if (exists) {
                      console.log('[RECEIVER] Thermal video stream already exists, skipping:', data.streamID);
                      return prev;
                    }
                    console.log('[RECEIVER] Adding thermal video stream to list:', newStream);
                    const updated = [...prev, newStream];
                    console.log('[RECEIVER] Updated thermalVideoStreamList length:', updated.length);
                    return updated;
                  });
                } else if (isAudio) {
                  await corelink.subscribe({ streamIDs: [data.streamID] });
                  const newStream = {
                    streamID: data.streamID,
                    type: data.type,
                    meta: data.meta || '',
                    user: data.user || '',
                    apps: data.apps || [],
                  };
                  setAudioStreamList((prev) => {
                    // Check if stream already exists to avoid duplicates
                    const exists = prev.some(s => s.streamID === data.streamID);
                    if (exists) {
                      return prev;
                    }
                    return [...prev, newStream];
                  });
                } else if (isRobotControl) {
                  console.log(
                    ' [RECEIVER] Subscribing to robot-control stream:',
                    data.streamID,
                    'type:',
                    data.type
                  );
                  await corelink.subscribe({ streamIDs: [data.streamID] });
                  console.log(
                    ' [RECEIVER] Subscribed to NEW robot-control stream:',
                    data.streamID,
                    'from user:',
                    data.user
                  );
                }
              } catch (e) {
                console.error(' [RECEIVER] Error subscribing to stream:', e);
                console.error('   StreamID:', data.streamID);
                console.error('   Stream type:', data.type);
                console.error('   Stream user:', data.user);
              }
            } else {
              console.log(
                `Stream ${data.streamID} already exists or is own sender`
              );
            }
          }
        });

        corelink.on('sender', async (data) => {
          // Subscribe to robot-control senders from other users
          const isRobotControl = streamTypeMatches(
            data.type,
            robot_control_type
          );

          if (isRobotControl && data.user !== user) {
            try {
              await corelink.subscribe({ streamIDs: [data.senderID] });
            } catch (e) {
              console.error('Error subscribing to robot-control sender:', e);
            }
          }

          notifyAudio(isStreaming.current);
        });

        corelink.on('data', (streamID, data, header) => {

          if (header.type === 'video') {
            // Check both video and thermal video stream lists
            let index = videoStreamListRef.current.findIndex(
              (x) => x.streamID === streamID
            );
            let isThermal = false;
            
            // If not found in video list, check thermal video list
            if (index === -1) {
              const thermalIndex = thermalVideoStreamListRef.current.findIndex(
                (x) => x.streamID === streamID
              );
              if (thermalIndex !== -1) {
                // Adjust index: thermal streams come after video streams
                index = videoStreamListRef.current.length + thermalIndex;
                isThermal = true;
              }
            }
            
            // Only process if stream was found in either list
            if (index !== -1) {
              const img = new Image();
              img.src = arrayBufferToBase64(data);
              img.onload = () => {
                const ctx = contextListRef.current[index];
                if (ctx) {
                  ctx.drawImage(img, 0, 0, VIDEO_W, VIDEO_H);
                } else {
                  console.warn(`[DATA] Context at index ${index} is undefined for streamID ${streamID} (${isThermal ? 'thermal' : 'video'})`);
                }
              };
            } else {
              console.warn(`[DATA] StreamID ${streamID} not found in video or thermal video lists`);
            }
          }
          if (header.type === 'audio') {
            const floatArray = new Float32Array(data);
            if (audioNode.current && audioNode.current.port) {
              audioNode.current.port.postMessage(floatArray, [
                floatArray.buffer,
              ]);
            }
          }
          if (header.type === 'video update' && data.byteLength === 0) {
            // Check both video and thermal video stream lists
            let index = videoStreamListRef.current.findIndex(
              (x) => x.streamID === streamID
            );
            let streamList = videoStreamListRef.current;
            
            // If not found in video list, check thermal video list
            if (index === -1) {
              const thermalIndex = thermalVideoStreamListRef.current.findIndex(
                (x) => x.streamID === streamID
              );
              if (thermalIndex !== -1) {
                // Adjust index: thermal streams come after video streams
                index = videoStreamListRef.current.length + thermalIndex;
                streamList = thermalVideoStreamListRef.current;
              }
            }
            
            // Only process if stream was found in either list
            if (index !== -1) {
              const streamIndex = index < videoStreamListRef.current.length 
                ? index 
                : index - videoStreamListRef.current.length;
              const user = streamList[streamIndex].user;
              setNameCanvasB(user, contextListRef.current[index]);
            }
          }
          if (header.type === 'audio update') {
            const index = audioStreamListRef.current.findIndex(
              (x) => x.streamID === streamID
            );
            const statusRef = statusListRef.current[index];
            statusRef.textContent = data.byteLength === 0 ? 'Muted' : 'Unmuted';
          }

        });

        corelink.on('stale', (msg) => {
          console.log('stale: ', msg);
          let type = VIDEO_TYPE;
          let index = videoStreamListRef.current.findIndex(
            (x) => x.streamID === msg.streamID
          );
          if (index === -1) {
            index = thermalVideoStreamListRef.current.findIndex(
              (x) => x.streamID === msg.streamID
            );
            if (index !== -1) {
              type = THERMAL_VIDEO_TYPE;
            }
          }
          if (index === -1) {
            index = audioStreamListRef.current.findIndex(
              (x) => x.streamID === msg.streamID
            );
            if (index !== -1) {
              type = AUDIO_TYPE;
            }
          }
          if (index === -1) {
            type = null;
          }

          if (type === VIDEO_TYPE) {
            if (canvasListRef.current[index]) {
              canvasListRef.current[index].width = 0;
              canvasListRef.current.splice(index, 1);
              contextListRef.current.splice(index, 1);
            } else {
              console.warn(`Canvas at index ${index} is undefined.`);
            }
            setVideoStreamList((prev) =>
              prev.filter((stream) => stream.streamID !== msg.streamID)
            );
          } else if (type === THERMAL_VIDEO_TYPE) {
            if (canvasListRef.current[index]) {
              canvasListRef.current[index].width = 0;
              canvasListRef.current.splice(index, 1);
              contextListRef.current.splice(index, 1);
            } else {
              console.warn(`Canvas at index ${index} is undefined.`);
            }
            setThermalVideoStreamList((prev) =>
              prev.filter((stream) => stream.streamID !== msg.streamID)
            );
            console.log('Thermal video stream removed: ', msg.streamID);
          } else if (type === AUDIO_TYPE) {
            setAudioStreamList((prev) =>
              prev.filter((stream) => stream.streamID !== msg.streamID)
            );
          }
        });
      });
    };

    if (
      !startedInit.current &&
      videoStreamListRef.current &&
      videoStreamListRef.current.length === 0 &&
      thermalVideoStreamListRef.current &&
      thermalVideoStreamListRef.current.length === 0 &&
      audioStreamListRef.current &&
      audioStreamListRef.current.length === 0
    ) {
      console.log('Starting initCorelinkData...');
      startedInit.current = true;
      initCorelinkData();
    }
  }, [
    setVideoStreamList,
    setAudioStreamList,
    setThermalVideoStreamList,
    videoStreamListRef,
    audioStreamListRef,
    thermalVideoStreamListRef,
    startedInit,
    audioNode,
    setNameCanvasB,
  ]);

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const binaryString = String.fromCharCode.apply(null, bytes);
    return 'data:image/webp;base64,' + btoa(binaryString);
  }

  const unloadCorelink = useUnloadCorelink(workspace);

  const sendVideo = (buffer) => {
    corelink.send(videoSenderID, buffer, { type: 'video' });
  };

  const sendAudio = (buffer) => {
    corelink.send(audioSenderID, buffer, { type: 'audio' });
  };

  const notifyVideo = (isOn) => {
    const data = new Uint8Array(isOn ? 1 : 0);
    corelink.send(videoSenderID, data, { type: 'video update' });
  };

  const notifyAudio = (isOn) => {
    const data = new Uint8Array(isOn ? 1 : 0);
    corelink.send(audioSenderID, data, { type: 'audio update' });
  };

  return {
    unloadCorelink,
    sendVideo,
    sendAudio,
    notifyVideo,
    notifyAudio,
  };
};

export default useCorelink;
