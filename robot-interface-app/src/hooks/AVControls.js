import {useState, useEffect, useRef, useCallback} from 'react';
import Grid from '@mui/material/Grid';  // for mediaRenderComponent
import corelink from "../corelink.lib"

import useSnackbar from './Snackbar';
import useCorelink from '../hooks/Corelink';
import { useMeeting } from '../contexts/MeetingContext';

const useAVControls = (user, workspace) => {

  const {
    videoSenderID, audioSenderID,
    receiverIDs, setReceiverIDs,
    initMediaSource, setInitMediaSource
  } = useMeeting();

  // State
  const [isAudioMuted, setIsAudioMuted] = useState(true);
  const [isVideoOff, setIsVideoOff] = useState(true);

  // Refs
  const mediaRecorder = useRef(null);
  const audioMediaRecorder = useRef(null);
  const mediaSource = useRef(null);
  const mediaSourceBuffer = useRef(null);
  const mediaRefs = useRef([]);
  const audioStreamRef = useRef(null);
  const videoStreamRef = useRef(null);

  const mediaSources = useRef([]);
  const mediaSourceBuffers = useRef([]);
  const updateBuffers = useRef([]);
  
  // Hooks
  const { showSnackbar } = useSnackbar();

  const { unloadCorelink } = useCorelink({
    user, workspace, 
    mediaRecorder, audioMediaRecorder, 
    mediaSources, mediaSourceBuffers, updateBuffers
  });
  
  // --
  useEffect(() => {
    if (!initMediaSource) {
      mediaSource.current = new MediaSource();
      if (videoStreamRef.current) {  // Ensure video element exists
        videoStreamRef.current.src = URL.createObjectURL(mediaSource.current);
        mediaSource.current.addEventListener('sourceopen', run);
      } else {
          console.error("Error: Make sure the video element is rendered");
      }
    }

    async function run() {
      mediaSourceBuffer.current = mediaSource.current.addSourceBuffer('video/webm; codecs="vp9"');
      if (!initMediaSource) {
        setInitMediaSource(true);
      }
    }
  }, [initMediaSource, setInitMediaSource, mediaSource]);

  useEffect(() => {

    const setupRxMediaBuffers = async () => {
      for (let i = 0; i < receiverIDs.length; i++) {
        if (!mediaSources.current[i] && mediaRefs.current[i]) {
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
    }
    if (receiverIDs.length > 0 && initMediaSource) setupRxMediaBuffers();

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

  }, [receiverIDs, initMediaSource, videoSenderID, setReceiverIDs]);

  const unloadAV = () => {
    if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
      mediaRecorder.current.stop();
    }

    if (audioMediaRecorder.current && audioMediaRecorder.current.state !== 'inactive') {
      audioMediaRecorder.current.stop();
    }

    videoStreamRef.current?.getTracks().forEach(track => track.stop());
    audioStreamRef.current?.getTracks().forEach(track => track.stop());
  }

  // Toggles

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

            audioMediaRecorder.current.start(10);
            showSnackbar('Audio started');
            setIsAudioMuted(false);
          } else if (audioMediaRecorder.current.state === 'paused') {
            audioMediaRecorder.current.resume();
            showSnackbar('Audio resumed');
            setIsAudioMuted(false);
          } else {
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
    }, [isAudioMuted, audioSenderID, audioMediaRecorder, showSnackbar]);

    const toggleVideo = useCallback(async () => {
      if (initMediaSource) {
        console.log("toggling video");
        try {
            if (!mediaRecorder.current || !videoStreamRef.current || videoStreamRef.current.getTracks().every(track => track.readyState === 'ended')) {
              if (videoStreamRef.current instanceof MediaStream) {
                videoStreamRef.current?.getTracks().forEach(track => track.stop());
              }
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
                  data.data.arrayBuffer().then((buffer) => {
    
                    // Update OWN video source buffer
                    if (mediaSourceBuffer.current && !mediaSourceBuffer.current.updating) {
                      mediaSourceBuffer.current.appendBuffer(buffer);
                    }

                    corelink.send(videoSenderID, buffer, {type: 'video'});
                    
                  });
                }
              };
    
              mediaRecorder.current.start(1000);
              showSnackbar('Video started');
              setIsVideoOff(false);
            } else if (mediaRecorder.current.state === 'paused') {
              mediaRecorder.current.resume();
              showSnackbar('Video resumed');
              setIsVideoOff(false);
            } else {
              mediaRecorder.current.stop();
              videoStreamRef.current.getTracks().forEach(track => track.stop());
              showSnackbar('Video stopped');
              setIsVideoOff(true);
            }
          } catch (error) {
            console.error('Error toggling video:', error);
            showSnackbar('Error toggling video');
          }
        }
    }, [isVideoOff, videoSenderID, mediaRecorder, mediaSourceBuffer, mediaSourceBuffers, initMediaSource, showSnackbar]);


    // Note: Move this to a separate component if adding complexity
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

    const addToRefs = el => {
      if (el && mediaRefs.current && !mediaRefs.current.includes(el)) {
        mediaRefs.current.push(el);
      }
    };

    return {
      toggleAudio, toggleVideo,
      isAudioMuted, isVideoOff,
      videoStreamRef, audioStreamRef,
      unloadAV, unloadCorelink,
      renderMediaComponent
    };
}

export default useAVControls;