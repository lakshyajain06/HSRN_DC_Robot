import {useState, useEffect, useRef, useCallback} from 'react';
import Grid from '@mui/material/Grid';  // for mediaRenderComponent
import corelink from "../corelink.lib"

import useSnackbar from './Snackbar';
import { useMeeting } from '../contexts/MeetingContext';

const useAVControls = ({mediaRecorder, audioMediaRecorder}) => {

  const { 
    videoSenderID, audioSenderID, 
    receiverIDs, setReceiverIDs,
    mediaSources, mediaSourceBuffers,
    initMediaSource, 
    updateBuffers
  } = useMeeting();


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
    return Math.max(z * standardDeviation + mean, 0);
  }

  const VIDEO_TIMESLICE = 10;
  const MAX_LATENCY = 100;

  // State
  const [isAudioMuted, setIsAudioMuted] = useState(true);
  const [isVideoOff, setIsVideoOff] = useState(true);
  const [isLogging, setLogging] = useState(false);
  const [averageLatency, setAverageLatency] = useState(0);
  const [jitter, setJitter] = useState(0);


  // Refs
  // const sourceBuffer = useRef([]);
  const mediaRefs = useRef([]);
  const audioStreamRef = useRef(null);
  const videoStreamRef = useRef(null);
  const myReceiverIndex = useRef(null);
  const currentTimeRef = useRef(performance.now());
  // --

  // Hooks
  const { showSnackbar } = useSnackbar();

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
                mediaSourceBuffers.current[index].mode = "sequence";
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

            showSnackbar('Audio stopped');
            setIsAudioMuted(true);
          }
        } catch (error) {
          console.error('Error toggling audio:', error);
          showSnackbar('Error toggling audio');
        }
      }
    }, [isAudioMuted, audioSenderID, audioMediaRecorder, showSnackbar]);
  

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
              mimeType: 'video/webm; codecs=vp9, opus',
            });
  
            mediaRecorder.current.ondataavailable = (data) => {
              if (isLogging) {
                const newTime = performance.now();
                const timeDifference = newTime - currentTimeRef.current;
                console.log(`Time since last data was available: ${timeDifference} ms`);
                currentTimeRef.current = newTime;
              }

              if (data.data.size > 0) {
                data.data.arrayBuffer().then(async (buffer) => {
                  if (myReceiverIndex != null & mediaSourceBuffers.current[myReceiverIndex.current] != null) {
                    mediaSourceBuffers.current[myReceiverIndex.current].appendBuffer(buffer);
                  }
                  await sleep(getLatency(averageLatency, jitter));
                  corelink.send(videoSenderID, buffer, {type: 'video'});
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

            if (myReceiverIndex.current != null && mediaSourceBuffers.current[myReceiverIndex.current]) {
              const sourceBuffer = mediaSourceBuffers.current[myReceiverIndex.current];
              if (sourceBuffer.updating) {
                sourceBuffer.abort();
              }
              // sourceBuffer.remove(0, sourceBuffer.buffered.end(0));
            }

            showSnackbar('Video stopped');
            setIsVideoOff(true);

          }
        } catch (error) {
          console.error('Error toggling video:', error);
          showSnackbar('Error toggling video');
        }
      }
    }, [isVideoOff, videoSenderID, mediaRecorder, mediaSourceBuffers, showSnackbar, isLogging, averageLatency, jitter]);


      // Note: Move this to a separate component if adding complexity
    const renderMediaComponent = (streamID, i) => {
      // console.log('renderMediaComponent', receiverIDs[i].type);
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
      toggleAudio, toggleVideo, setLogging,
      handleLatencySliderChange, handleLatencyInputChange, handleBlur, handleJitterBlur, handleJitterInputChange,
      isAudioMuted, isVideoOff, jitter, averageLatency,
      videoStreamRef, audioStreamRef,
      myReceiverIndex,

      unloadAV,
      renderMediaComponent
    };
}

export default useAVControls;