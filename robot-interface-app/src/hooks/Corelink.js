import { useEffect, useRef } from 'react';
import corelink from '../corelink.lib';

import { useMeeting } from '../contexts/MeetingContext';
import useCanvas from '../hooks/Canvas';
import useUnloadCorelink from '../hooks/Unload';
import useRobotAudio from '../hooks/RobotAudio';
import {
  AUDIO_TYPE,
  VIDEO_TYPE,
  ROBOT_CONTROL_TYPE,
  ROBOT_AUDIO_TYPE,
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

  // Initialize robot audio handling
  const robotAudio = useRobotAudio();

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
  } = useMeeting();

  const { setNameCanvasB } = useCanvas();

  const videoStreamListRef = useRef(videoStreamList);
  const audioStreamListRef = useRef(audioStreamList);
  const startedInit = useRef(false);

  useEffect(() => {
    videoStreamListRef.current = videoStreamList;
    audioStreamListRef.current = audioStreamList;
  }, [videoStreamList, audioStreamList]);

  const myReceiverID = useRef(null);

  const audio_sender_type = `${AUDIO_TYPE}`;
  const video_sender_type = `${VIDEO_TYPE}`;
  const robot_control_type = `${ROBOT_CONTROL_TYPE}`;
  const robot_audio_type = `${ROBOT_AUDIO_TYPE}`;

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
        const response = await corelink.createReceiver({
          workspace: workspace,
          protocol: 'ws',
          echo: true,
          alert: true,
          subscribe: false,
        });

        myReceiverID.current = response.streamID;
        for (const stream of response.streamList) {

          // Handle format variations in stream type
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

          const isVideoType =
            streamTypeMatches(stream.type, video_sender_type) ||
            (typeof stream.type === 'string' &&
              stream.type.includes('browser-video'));
          const isAudioType = streamTypeMatches(stream.type, audio_sender_type);
          const isRobotAudioType = streamTypeMatches(stream.type, robot_audio_type);
          const isRobotControlType = streamTypeMatches(
            stream.type,
            robot_control_type
          );


          // Allow robot streams (Testuser) OR different users
          const isRobotStream =
            stream.user === 'Testuser' || stream.user === 'RobotController';
          /*const shouldProcess =
            (isVideoType || isAudioType || isRobotAudioType || isRobotControlType) &&
            (stream.user !== user || isRobotStream);*/
          const shouldProcess =
              isRobotAudioType ||
              isRobotControlType ||
              ((isVideoType || isAudioType) && stream.user !== user);


          if (shouldProcess && stream.streamID) {
            try {
              if (isVideoType) {
                await corelink.subscribe({ streamIDs: [stream.streamID] });
                const newStream = {
                  streamID: stream.streamID,
                  type: stream.type,
                  meta: stream.meta || '',
                  user: stream.user || '',
                  apps: stream.apps || [],
                };
                setVideoStreamList((prev) => [...prev, newStream]);
              } else if (isAudioType) {
                await corelink.subscribe({ streamIDs: [stream.streamID] });
                const newStream = {
                  streamID: stream.streamID,
                  type: stream.type,
                  meta: stream.meta || '',
                  user: stream.user || '',
                  apps: stream.apps || [],
                };
                setAudioStreamList((prev) => [...prev, newStream]);
              } else if (isRobotAudioType) {
                console.log('[Corelink] Subscribed to robot-audio stream:', stream.streamID);
                await corelink.subscribe({ streamIDs: [stream.streamID] });
                const newStream = {
                  streamID: stream.streamID,
                  type: stream.type,
                  meta: stream.meta || '',
                  user: stream.user || '',
                  apps: stream.apps || [],
                };
                setAudioStreamList((prev) => [...prev, newStream]);
              } else if (isRobotControlType) {
                await corelink.subscribe({ streamIDs: [stream.streamID] });
              }
            } catch (e) {
              console.error('Error subscribing to stream:', e);
            }
          }
        }
        // setReceiverIDs(response.streamList);
      } catch (e) {
        console.log(e);
      }
    };

    const initCorelinkData = async () => {
      initCorelinkStreams().then(() => {
        corelink.on('receiver', async (data) => {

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

          const isRobotControl = streamTypeMatches(
            data.type,
            robot_control_type
          );
          const isVideo =
            streamTypeMatches(data.type, video_sender_type) ||
            (typeof data.type === 'string' &&
              data.type.includes('browser-video'));
          const isAudio = streamTypeMatches(data.type, audio_sender_type);
          const isRobotAudio = streamTypeMatches(data.type, robot_audio_type);


          if (data.streamID && (isVideo || isAudio || isRobotAudio || isRobotControl)) {
            let existingStream = videoStreamListRef.current.find(
              (stream) => stream.streamID === data.streamID
            );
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
                  setVideoStreamList((prev) => [...prev, newStream]);
                } else if (isAudio) {
                  await corelink.subscribe({ streamIDs: [data.streamID] });
                  const newStream = {
                    streamID: data.streamID,
                    type: data.type,
                    meta: data.meta || '',
                    user: data.user || '',
                    apps: data.apps || [],
                  };
                  setAudioStreamList((prev) => [...prev, newStream]);
                } else if (isRobotAudio) {
                  console.log('[Corelink] Subscribed to robot-audio stream:', data.streamID);
                  await corelink.subscribe({ streamIDs: [data.streamID] });
                  const newStream = {
                    streamID: data.streamID,
                    type: data.type,
                    meta: data.meta || '',
                    user: data.user || '',
                    apps: data.apps || [],
                  };
                  setAudioStreamList((prev) => [...prev, newStream]);
                } else if (isRobotControl) {
                  await corelink.subscribe({ streamIDs: [data.streamID] });
                }
              } catch (e) {
                console.error('[Corelink] Error subscribing:', e.message);
              }
            }
          }
        });

        corelink.on('sender', async (data) => {

          // Handle format variations in stream type (string, array string, etc.)
          const streamTypeMatches = (receivedType, expectedType) => {
            if (!receivedType) return false;
            const receivedStr = String(receivedType);
            const expectedStr = String(expectedType);

            // Exact match
            if (receivedStr === expectedStr) return true;

            // Check if expected type is contained in received type (handles "['robot-control']\n" format)
            if (receivedStr.includes(expectedStr)) return true;

            // Check if received type without brackets/whitespace matches
            const cleanedReceived = receivedStr
              .replace(/[\[\]'\n]/g, '')
              .trim();
            const cleanedExpected = expectedStr
              .replace(/[\[\]'\n]/g, '')
              .trim();
            if (cleanedReceived === cleanedExpected) return true;

            return false;
          };

          // Subscribe to robot-control senders from other users
          // Handle both "robot-control" and "['robot-control']\n" formats
          const isRobotControl = streamTypeMatches(
            data.type,
            robot_control_type
          );

          if (isRobotControl && data.user !== user) {
            try {
              await corelink.subscribe({ streamIDs: [data.senderID] });
            } catch (e) {
              console.error('[Corelink] Error subscribing:', e.message);
            }
          }

          notifyAudio(isStreaming.current);
        });

        // Counter for selective logging
        let audioPacketCount = 0;
        let heartbeatCount = 0;

        corelink.on('data', (streamID, data, header) => {
          console.log(`📡 [RAW DATA DETECTED] Stream: ${streamID} | Header:`, header);

          // Reduce log spam - only log audio every 200 packets and heartbeats every 5
          const isAudio = header?.type === 'audio';
          const isHeartbeat = header?.heartbeat === 'true';
          
          if (isAudio) {
            audioPacketCount++;
          } else if (isHeartbeat) {
            heartbeatCount++;
            if (heartbeatCount % 5 === 0) {
              // Decode and log heartbeat
              try {
                const textDecoder = new TextDecoder('utf-8');
                const jsonStr = textDecoder.decode(data);
                const heartbeatData = JSON.parse(jsonStr);
                console.log('[Corelink] Heartbeat #' + heartbeatData.counter);
              } catch (e) {
                console.log('[Corelink] Heartbeat #' + heartbeatCount);
              }
            }
          }
          
          if (header.type === 'video') {
            const index = videoStreamListRef.current.findIndex(
              (x) => x.streamID === streamID
            );
            const img = new Image();
            img.src = arrayBufferToBase64(data);
            img.onload = () => {
              const ctx = contextListRef.current[index];
              ctx.drawImage(img, 0, 0, VIDEO_W, VIDEO_H);
            };
          }
          
          // Handle robot audio (Opus-encoded from robot controller)
          if (header.type === 'audio' && header['content-type'] === 'audio/opus') {
            robotAudio.handleRobotAudioData(data, header);
          }
          // Handle regular peer audio (Float32 from browsers)
          else if (header.type === 'audio') {
            const floatArray = new Float32Array(data);
            if (audioNode.current && audioNode.current.port) {
              audioNode.current.port.postMessage(floatArray, [
                floatArray.buffer,
              ]);
            }
          }
          if (header.type === 'video update' && data.byteLength === 0) {
            const index = videoStreamListRef.current.findIndex(
              (x) => x.streamID === streamID
            );
            const user = videoStreamListRef.current[index].user;
            setNameCanvasB(user, contextListRef.current[index]);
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
          let type = VIDEO_TYPE;
          let index = videoStreamListRef.current.findIndex(
            (x) => x.streamID === msg.streamID
          );
          if (index === -1) {
            index = audioStreamListRef.current.findIndex(
              (x) => x.streamID === msg.streamID
            );
            type = AUDIO_TYPE;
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
      audioStreamListRef.current &&
      audioStreamListRef.current.length === 0
    ) {
      startedInit.current = true;
      initCorelinkData();
    }
  }, [
    setVideoStreamList,
    setAudioStreamList,
    videoStreamListRef,
    audioStreamListRef,
    myReceiverID,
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
    // console.log("Sending video buffer: ", buffer);
    corelink.send(videoSenderID, buffer, { type: 'video' });
  };

  const sendAudio = (buffer) => {
    // console.log("Sending audio buffer: ", buffer);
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
    robotAudio,
  };
};

export default useCorelink;
