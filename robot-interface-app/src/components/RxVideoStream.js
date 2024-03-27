import { useState, useRef, useEffect } from 'react';
import PropTypes from 'prop-types';

const RxVideoStream = (props) => {
  const {
    videoBuffer,
    sourceBuffer,
    streamID,
    initSourceBuffers,
    setInitSourceBuffers,
    index,
    receiverIDs,
    updateInitSourceBuffers,
  } = props;

  console.log('RxVideoStream');
  console.log('initSourceBuffers = ', initSourceBuffers);

  const [initMediaSource, setInitMediaSource] = useState(false);
  const mediaSource = useRef(null);
  const videoElement = useRef(null);

  useEffect(() => {
    // corelink.setDebug(false);
    if (!initMediaSource && streamID && receiverIDs.length > 0) {
      mediaSource.current = new MediaSource();
      videoElement.current.src = URL.createObjectURL(mediaSource.current);
      mediaSource.current.addEventListener('sourceopen', run);
      mediaSource.current.addEventListener('sourceclose', close);
      mediaSource.current.addEventListener('sourceended', ended);
    }
  });

  useEffect(() => {
    const initSourceBuffer = () => {
      console.log('updating initSourceBuffer');

      if (!receiverIDs.every((obj) => initSourceBuffers[obj.streamID] === true)) {
        /* let res = initSourceBuffers;
        res[streamID] = true;
        setInitSourceBuffers(res); */
        updateInitSourceBuffers(streamID);
      }
    }

     if (!initSourceBuffers[streamID] && initMediaSource) initSourceBuffer();
  }, [initMediaSource]);

  const run = async () => {
    setInitMediaSource(true);

    console.log('setup SourceBuffer streamID = ', streamID);

    sourceBuffer.current[streamID] = await mediaSource.current.addSourceBuffer('video/webm;codecs=vp9');

    console.log('sourceBuffer set = ', sourceBuffer);

    sourceBuffer.current[streamID].addEventListener('updateend', () => {
      console.log('streamID = ', streamID);
      if (videoBuffer.current[streamID].length > 0) {
        sourceBuffer.current[streamID].appendBuffer(videoBuffer.current[streamID].shift());
      }
      console.log('UPDATEEND');
    });
  }

  const close = async () => {
    console.log('SOURCE CLOSED');
  }

  const ended = async () => {
    console.log('SOURCE ENDED');
  }

  return (
    <div>
      <h3>Video {streamID}</h3>
      <video ref={videoElement} autoPlay muted></video>
    </div>
  );
}

export default RxVideoStream;

