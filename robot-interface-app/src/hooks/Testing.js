import { useCallback, useEffect, useRef, useState } from "react";
import corelink from "../corelink.lib";
import { IS_TESTING } from "../constants/corelink_const";
import { useMeeting } from "../contexts/MeetingContext";

const useTesting = () => {
  const [webCount, setWebCount] = useState(0);
  const [testingSenderID, setTestingSenderID] = useState(null);

  const webCountRef = useRef(0);

  function str2ab(str) {
    const buf = new window.ArrayBuffer(str.length); // 2 bytes for each char
    const bufView = new window.Uint8Array(buf);
    for (let i = 0; i < str.length; i += 1) {
      bufView[i] = str.charCodeAt(i);
    }
    return buf;
  }

  const sendToTesting = useCallback(
    (buffer, count = -1) => {
      if (!IS_TESTING) return;
      if (!buffer) return;
      if (!testingSenderID) {
        console.warn(
          "[TESTING] No control sender ID available, cannot send testing data.",
        );
        return;
      }
      let data = str2ab(JSON.stringify({ ack: 1 }));

      if (count === -1) {
        const currentCount = webCountRef.current;
        corelink.send(testingSenderID, data, {
          type: "video_" + currentCount,
        });
        setWebCount((prev) => {
          const next = prev + 1;
          webCountRef.current = next;
          return next;
        });
        console.log("[TESTING] Sent video_" + currentCount);
      } else {
        corelink.send(testingSenderID, data, { type: "video_" + count });
        console.log("[TESTING] Sent video_" + count);
      }
    },
    [testingSenderID, webCount, setWebCount],
  );

  return { sendToTesting, setTestingSenderID };
};

export default useTesting;
