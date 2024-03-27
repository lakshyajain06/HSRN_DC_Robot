import './App.css';
import { useEffect, useState, useRef } from 'react';
import corelink from './corelink.lib';

let senderStreamID;

function App() {
  const [initMediaSource, setInitMediaSource] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [senderID, setSenderID] = useState(null);
  const [receiverIDs, setReceiverIDs] = useState([]);
  const mediaSource = useRef();
  const sourceBuffer = useRef([]);
  const updateBuffer = useRef([]);
  const videoElement = useRef(null);
  const videoSourceBuffers = useRef([]);
  const mediaSources = useRef([]);
  const videoRefs = useRef([]);
  const updateBuffers = useRef([]);
  const mediaRecorder = useRef(null);

  useEffect(() => {
    corelink.setDebug(false);
    if (!initMediaSource) {
      mediaSource.current = new MediaSource();
      videoElement.current.src = URL.createObjectURL(mediaSource.current);
      mediaSource.current.addEventListener('sourceopen', run);
    }
  });

  useEffect(() => {
    const initCorelinkData = async () => {
      senderStreamID = await corelink.createSender({
        workspace: "Holodeck", protocol: "ws", type: "browser-video",
      }).catch(e => console.log(e));
      console.log('senderID = ', senderStreamID);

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
            // updateBuffer.current.push(buffer);
            console.log('sent buffer = ', buffer);
            if (!sourceBuffer.current.update && updateBuffer.current.length === 0) {
              try {
                console.log('senderID = ', senderStreamID);
                corelink.send(senderStreamID, buffer);
                sourceBuffer.current.appendBuffer(buffer);
              } catch (e) {
                console.log('videoElement error = ', videoElement.current.error);
                console.log(e)
              };
            } else {
              updateBuffer.current.push(buffer);
            }
          });
        }

      await corelink.createReceiver({
        workspace: "Holodeck", protocol: "ws", type: "browser-video", echo: true, alert: true,
      }).then(streamIDs => setReceiverIDs(streamIDs)).catch(e => console.log(e));
    }

      corelink.on('receiver', async (data) => {
        console.log('receiver callback data = ', data);
        await corelink.subscribe({ streamIDs: [data.streamIDs]}).catch(e => console.log(e));
      });

      corelink.on('sender', async (data) => {
        if (mediaRecorder.current) {
          console.log('sender callback data = ', data);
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
            username: "Testuser",
            password: "Testpassword"
          },
          {
            ControlPort: 20012,
            ControlIP: "127.0.0.1"
          }
        ).then(() => setAuthenticated(true));
      } catch (e) {};
    }

    if (initMediaSource) initCorelinkControl();
  }, [initMediaSource]);

  useEffect(() => {
    const initVideoTxStream = async () => {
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
            // updateBuffer.current.push(buffer);
            console.log('sent buffer = ', buffer);
            corelink.send(senderID, buffer);
          });
        }
      // mediaRecorder.start(50);
    }

    // if (senderID !== null) initVideoTxStream();
  }, [senderID]);

  useEffect(() => {
    // console.log('receiverIDs = ', receiverIDs);
    // console.log('initMediaSource = ', initMediaSource);
    const setupRxVideoBuffers = async () => {

      // console.log('setupRxVideoBuffers');
      // console.log('receiverIDs = ', receiverIDs);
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
            // console.log('UPDATEEND');
          });
        });

        /* console.log('receiverIDs[i] = ', receiverIDs[i].streamID);
        videoSourceBuffers.current[receiverIDs[i].streamID] = await mediaSource.current.addSourceBuffer('video/webm;codecs=vp9');
        console.log('INIT videoSourceBuffers.current = ', videoSourceBuffers.current);
        videoSourceBuffers.current[receiverIDs[i].streamID].addEventListener('updateend', () => {
          if (updateBuffer.current.length > 0) {
            videoSourceBuffers.current[receiverIDs[i].streamID].appendBuffer(updateBuffer.current.shift());
          }
          console.log('UPDATEEND');
        }); */
      }

      corelink.on('data', (streamID, data) => {
        // console.log('dataCallback');
        // console.log('>> streamID = ', streamID);
        // console.log('>> videoSourceBuffers.current = ', videoSourceBuffers.current);
        // console.log('>> videoSourceBuffers.current[streamID] = ', videoSourceBuffers.current[streamID]);
        // console.log('>> updateBuffer = ', updateBuffers.current);
        // console.log('data = ', data);
        console.log('streamID = ', streamID);
        const index = receiverIDs.findIndex(x => x.streamID === streamID);
        // console.log('index = ', index);
        if (videoSourceBuffers.current[index]
          && !videoSourceBuffers.current[index].updating
          && updateBuffers.current[index].length === 0) {
          try {
            // console.log('TRY APPENDING DATA');
            // videoSourceBuffers.current[streamID].appendBuffer(data);
            videoSourceBuffers.current[index].appendBuffer(data);
          } catch (e) {
            console.log('videoElement error = ', videoElement.current.error);
            console.log(e)
          };
        } else if (videoSourceBuffers.current[index]) {
          updateBuffers.current[index].push(data);
        }
      })

    }

    if (receiverIDs.length > 0 && initMediaSource) setupRxVideoBuffers();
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

  const run = async () => {
    setInitMediaSource(true);
    sourceBuffer.current = mediaSource.current.addSourceBuffer('video/webm;codecs=vp9');

    /* corelink.on('data', (streamID, data) => {
      if (!sourceBuffer.current.update && updateBuffer.current.length === 0) {
        try {
          sourceBuffer.current.appendBuffer(data);
        } catch (e) {
          console.log('videoElement error = ', videoElement.current.error);
          console.log(e)
        };
      } else {
        updateBuffer.current.push(data);
      }
    });*/

    sourceBuffer.current.addEventListener('updateend', () => {
      if (updateBuffer.current.length > 0) {
        sourceBuffer.current.appendBuffer(updateBuffer.current.shift());
      }
    });
  };

  return (
    <div className="App">
      <video ref={videoElement} id="video" autoPlay muted></video>
      {receiverIDs.length > 0 ?
        <>
          {receiverIDs.map((obj, i) => {
            return(renderVideoComponent(obj.streamID, i))
          })}
        </>
      :
        <></>
      }
    </div>
  );
}

export default App;
