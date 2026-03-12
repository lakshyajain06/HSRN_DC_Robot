import React, { useEffect } from "react";
import { Joystick } from "react-joystick-component";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import KeyboardVoiceIcon from "@mui/icons-material/KeyboardVoice";
import MicOffIcon from "@mui/icons-material/MicOff";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import CallEndIcon from "@mui/icons-material/CallEnd";
import IconButton from "@mui/material/IconButton";
import Slider from "@mui/material/Slider";
import Typography from "@mui/material/Typography";
import Paper from "@mui/material/Paper";

import useSnackbar from "../hooks/Snackbar";
import useAV from "../hooks/AV";
import useRobotControls from "../hooks/RobotControls";

import { MeetingProvider, useMeeting } from "../contexts/MeetingContext";
import { maxContraints, minContraints } from "../constants/motor_const";
import { useNavigate } from "react-router-dom";
import { VIDEO_W, VIDEO_H } from "../constants/corelink_const";

export default function ControllerPage({ connection, updateConnection }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!connection.user || !connection.workspace) {
      navigate("/prelanding");
    }
  }, [connection.user, connection.workspace, navigate]);

  if (!connection.user || !connection.workspace) {
    return null;
  }
  return (
    <MeetingProvider>
      <ControllerPageContent
        connection={connection}
        updateConnection={updateConnection}
      />
    </MeetingProvider>
  );
}
function valuetext(value) {
  return `${value}`;
}

function ControllerPageContent({ connection, updateConnection }) {
  const workspace = connection.workspace;
  console.log(connection);
  const navigate = useNavigate();

  const { setInMeeting, videoStreamList } = useMeeting();

  // Hooks
  const { showSnackbar, SnackbarComponent } = useSnackbar();

  const {
    toggleAudio,
    toggleVideo,
    isAudioOn,
    isVideoOn,
    videoRef,
    canvasRef,
    unloadAV,
    unloadCorelink,
    renderMediaComponent,
  } = useAV(connection.user, connection.workspace, showSnackbar);

  const {
    handleStart,
    handleMove,
    handleStop,
    renderTick,
    sliderRef,
    sliderTextRef,
    sliderValues,
    displayInput,
  } = useRobotControls();

  // Variables
  const VIDEO_WPX = `${VIDEO_W}px`;
  const VIDEO_HPX = `${VIDEO_H}px`;

  // --
  useEffect(() => {
    setInMeeting(true);
    // beforeunload: Only show confirmation dialog, do NOT cleanup here
    const handleBeforeUnload = (ev) => {
      ev.preventDefault();
      ev.returnValue = "Are you sure you want to close?";
      return ev.returnValue;
    };

    // unload: Cleanup only when user confirms leaving (after clicking "Leave" or "Reload")
    const handleUnload = () => {
      unloadAV();
      unloadCorelink(true);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("unload", handleUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("unload", handleUnload);
    };
  }, [unloadAV, unloadCorelink]);

  const handleEndCall = async () => {
    console.log("[ControllerPage] Ending call and returning to landing...");
    await unloadAV();
    await unloadCorelink(true);
    setInMeeting(false);
    navigate("/landing");
  };

  const applyStyle = () => {
    const videoElement = document.getElementById("video");
    if (videoElement) {
      const isFlipped = videoElement.style.transform === "rotateY(180deg)";
      if (isFlipped) {
        videoElement.style.transform = "";
        videoElement.style.WebkitTransform = "";
        videoElement.style.MozTransform = "";
      } else {
        videoElement.style.transform = "rotateY(180deg)";
        videoElement.style.WebkitTransform = "rotateY(180deg)";
        videoElement.style.MozTransform = "rotateY(180deg)";
      }
    }
  };

  return (
    <Box height="100vh">
      <div className="maindiv">
        Workspace Name : {workspace}
        <div id="controls">
          {/* <div id='dock' className='button'>Dock</div>
        <div id='undock' className='button'>Restart</div> */}
          <div id="mirror" className="button" onClick={applyStyle}>
            Mirror Video
          </div>
        </div>
        <Grid container spacing={3}>
          <Grid item xs={4}>
            <React.Fragment key="myVideo">
              {isVideoOn ? (
                <>
                  <video
                    width={VIDEO_WPX}
                    ref={videoRef}
                    id="video"
                    autoPlay
                    muted
                  ></video>
                  <canvas
                    width={VIDEO_WPX}
                    height={VIDEO_HPX}
                    ref={canvasRef}
                    hidden
                  ></canvas>
                </>
              ) : (
                <>
                  <video
                    width={VIDEO_WPX}
                    ref={videoRef}
                    id="video"
                    autoPlay
                    muted
                    hidden
                  ></video>
                  <canvas
                    width={VIDEO_WPX}
                    height={VIDEO_HPX}
                    ref={canvasRef}
                  ></canvas>
                </>
              )}
            </React.Fragment>
          </Grid>

          {videoStreamList.length > 0 ? (
            <>
              {videoStreamList.map((obj, i) => {
                return (
                  <React.Fragment key={obj.streamID}>
                    {renderMediaComponent(obj.streamID, obj.user, i)}
                  </React.Fragment>
                );
              })}
            </>
          ) : (
            <></>
          )}
        </Grid>
      </div>

      <div>
        <Box
          sx={{
            position: "fixed",
            top: 16,
            right: 16,
            // width: 300,
            p: 2,
            zIndex: 1300, // stay on top
          }}
        >
          <Paper elevation={4} sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Motor Controls
            </Typography>

            <Box sx={{ display: "flex", flexDirection: "row", gap: 2 }}>
              {[0, 1, 2, 3, 4].map((val) => (
                <Box
                  key={val}
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <Typography>{val + 1}</Typography>
                  <Slider
                    ref={(el) => {
                      sliderRef.current[val] = el;
                    }}
                    key={`slider-${val}-${renderTick}`}
                    orientation="vertical"
                    valueLabelDisplay="auto"
                    defaultValue={sliderValues.current[val]}
                    aria-label={`Slider ${val + 1}`}
                    getAriaValueText={valuetext}
                    min={minContraints[val]}
                    max={maxContraints[val]}
                    step={1}
                    sx={{
                      height: 300,
                      pointerEvents: "none",
                      "& input": { pointerEvents: "auto" },
                      "& .MuiSlider-thumb": { display: "none" },
                    }}
                  />
                  <div
                    ref={(el) => {
                      sliderTextRef.current[val] = el;
                    }}
                  >
                    null
                  </div>
                </Box>
              ))}
            </Box>
          </Paper>
        </Box>
      </div>

      <Box
        position="fixed"
        width="100vw"
        bottom={0}
        backgroundColor="grey"
        sx={{
          p: 3,
        }}
      >
        <Grid
          container
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Grid item sx={{ ml: 4 }}>
            <Grid container spacing={7}>
              <Grid item>
                <IconButton
                  onClick={toggleAudio}
                  sx={{
                    bgcolor: "darkgrey",
                    "&:hover": { bgcolor: "lightgrey" },
                  }}
                >
                  {isAudioOn ? (
                    <KeyboardVoiceIcon sx={{ color: "white" }} />
                  ) : (
                    <MicOffIcon sx={{ color: "white" }} />
                  )}
                </IconButton>
              </Grid>
              <Grid item>
                <IconButton
                  onClick={toggleVideo}
                  sx={{
                    bgcolor: "darkgrey",
                    "&:hover": { bgcolor: "lightgrey" },
                  }}
                >
                  {isVideoOn ? (
                    <VideocamIcon sx={{ color: "white" }} />
                  ) : (
                    <VideocamOffIcon sx={{ color: "white" }} />
                  )}
                </IconButton>
              </Grid>
              <Grid item>
                <IconButton
                  onClick={handleEndCall}
                  sx={{ bgcolor: "red", "&:hover": { bgcolor: "#FFCCCB" } }}
                >
                  <CallEndIcon sx={{ color: "white" }} />
                </IconButton>
              </Grid>
            </Grid>
          </Grid>
          <Grid></Grid>
          <Grid item>
            <Box
              sx={{
                mr: 15,
                display: "flex",
                flexDirection: "row-reverse",
              }}
            >
              <Grid container spacing={3}>
                <Grid item xs={8}>
                  <Box
                    width="10vw"
                    sx={{
                      mt: 3,
                    }}
                  >
                    Battery: 100%
                  </Box>
                </Grid>
                <Grid item xs={4}>
                  <Joystick
                    start={handleStart}
                    move={handleMove}
                    stop={handleStop}
                    pos={displayInput}
                    size={75}
                  />
                </Grid>
              </Grid>
            </Box>
            {SnackbarComponent}
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}
