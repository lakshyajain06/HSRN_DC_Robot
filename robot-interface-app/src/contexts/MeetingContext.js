import React, { createContext, useState, useRef, useContext } from 'react';

// MASTER CONTEXT
const MeetingContext = createContext();

export const MeetingProvider = ({ children }) => {
  
  const [videoSenderID, setVideoSenderID] = useState(null);
  const [audioSenderID, setAudioSenderID] = useState(null);
  const [controlSenderID, setControlSenderID] = useState(null);
  const [receiverIDs, setReceiverIDs] = useState([]);
  const [initMediaSource, setInitMediaSource] = useState(false);
  
  return (
    <MeetingContext.Provider 
      value={{
        videoSenderID, setVideoSenderID,
        audioSenderID, setAudioSenderID,
        controlSenderID, setControlSenderID,
        receiverIDs, setReceiverIDs,
        initMediaSource, setInitMediaSource,
      }}>
      {children}
    </MeetingContext.Provider>
  );
};

export const useMeeting = () => useContext(MeetingContext);