import { useEffect, useState } from "react";
import corelink from "../corelink.lib";
import { IS_TESTING } from "../constants/corelink_const";
import { useMeeting } from "../context/MeetingContext";

const Testing = (videoSenderID) => {
  const [webCount, setWebCount] = useState(0);
  const { videoSenderID, isStreaming } = useMeeting();

  const [sendToTesting, setSendToTesting] = useState(() => {});

  useEffect(() => {
    if (IS_TESTING && !isStreaming) {
      const activeFunction = (buffer, count = 0) => {
        if (!count) {
          corelink.send(videoSenderID, buffer, { type: "video_" + webCount });
          setWebCount(count + 1);
        } else {
          corelink.send(videoSenderID, buffer, { type: "video_" + count });
        }
      };
      setSendToTesting(activeFunction);
    }
  }, [videoSenderID, isStreaming]);

  return { sendToTesting };
};
