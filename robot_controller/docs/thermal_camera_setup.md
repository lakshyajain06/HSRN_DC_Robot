# Thermal Camera Node Setup and Usage

This document provides comprehensive instructions for setting up and running the `TempThermalNode`, which captures thermal camera data and streams it through Corelink.

---

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Building the Thermal Camera Node](#building-the-thermal-camera-node)
4. [Running the Thermal Camera Node](#running-the-thermal-camera-node)
   - [Local Camera Device](#local-camera-device)
   - [Remote Camera Stream](#remote-camera-stream)
   - [Using Environment Variables](#using-environment-variables)
   - [Running Both Cameras Together](#running-both-cameras-together)
5. [Configuration Parameters](#configuration-parameters)
6. [Verification and Testing](#verification-and-testing)
7. [Integration with Corelink](#integration-with-corelink)
8. [Troubleshooting](#troubleshooting)

---

## Overview

The `TempThermalNode` is a ROS 2 node that:
- Captures thermal camera frames using OpenCV
- Publishes images to the `/thermal_data` ROS topic
- Supports both local camera devices and remote video streams
- Integrates with Corelink to stream thermal video to connected clients

**Default Configuration:**
- Resolution: 320x240 pixels
- Topic: `/thermal_data`
- Stream Type: `browser-thermal-video` (in Corelink)

---

## Prerequisites

### Required Software

1. **ROS 2 Humble** (Ubuntu 22.04) or **ROS 2 Jazzy** (Ubuntu 24.04)
   - Follow the [official ROS installation guide](https://docs.ros.org/en/humble/Installation.html)

2. **OpenCV** (with V4L2 support for local cameras)
   - Usually installed via ROS dependencies

3. **Corelink** (for streaming)
   - Integrated in the robot controller package

### Hardware Requirements

- Thermal camera device (USB or network stream)
- For local devices: Camera must be accessible via `/dev/video*` devices
- For remote streams: Network connection to stream source

---

## Building the Thermal Camera Node

### Step 1: Navigate to Robot Controller Directory

```bash
cd /path/to/data_center_robot/robot_controller
```

### Step 2: Build the Controller Package

Build the entire controller package (includes thermal camera node):

```bash
./ros-build.sh controller
```

Or build all packages:

```bash
./ros-build.sh all
```

### Step 3: Source the Workspace

```bash
source ros_ws/install/setup.bash
```

**Note:** You may need to source this in every new terminal, or add it to your `~/.bashrc`:

```bash
echo "source /path/to/data_center_robot/robot_controller/ros_ws/install/setup.bash" >> ~/.bashrc
```

---

## Running the Thermal Camera Node

The thermal camera node is run as part of the `corelink-controller` executable. The node can be configured via ROS parameters.

### Local Camera Device

To use a local thermal camera connected via USB:

```bash
ros2 run robot_controller corelink-controller --ros-args \
  -p thermal_local_cam:=true \
  -p thermal_cam_num:=0
```

**Parameters:**
- `thermal_local_cam:=true` - Use local camera device (default: `true`)
- `thermal_cam_num:=0` - Camera device number (default: `0`)

**Note:** Use `thermal_cam_num` (not `cam_num`) to avoid conflicts with the normal camera node.

**Finding Your Camera Device:**

On Linux, list available video devices:

```bash
ls -l /dev/video*
```

Or use `v4l2-ctl` to list devices:

```bash
v4l2-ctl --list-devices
```

**Example:** If your thermal camera is `/dev/video2`, use:

```bash
ros2 run robot_controller corelink-controller --ros-args \
  -p thermal_local_cam:=true \
  -p thermal_cam_num:=2
```

### Remote Camera Stream

To use a remote thermal camera stream (e.g., from ffmpeg or network camera):

```bash
ros2 run robot_controller corelink-controller --ros-args \
  -p thermal_local_cam:=false \
  -p thermal_url:=tcp://host.docker.internal:8081
```

**Parameters:**
- `thermal_local_cam:=false` - Use remote stream URL
- `thermal_url:=tcp://host.docker.internal:8081` - Stream URL (default: `tcp://host.docker.internal:8081`)

**Common URL Formats:**
- TCP: `tcp://hostname:port`
- RTSP: `rtsp://hostname:port/stream`
- HTTP: `http://hostname:port/stream.mjpg`

### Using Environment Variables

You can also set the thermal stream URL via environment variable:

```bash
export THERMAL_STREAM_URL="tcp://192.168.1.100:8081"
ros2 run robot_controller corelink-controller --ros-args -p thermal_local_cam:=false
```

The environment variable takes precedence over the `url` parameter.

### Quick Test Script

A test script is available for quick testing:

```bash
./test-thermal-camera.sh
```

This script:
- Sources the ROS workspace
- Runs the thermal camera node with default local camera settings
- Provides instructions for customization

### Running Both Cameras Together

The robot controller supports running both the normal camera (`CameraNode`) and thermal camera (`TempThermalNode`) simultaneously. Each camera can be configured independently using separate parameter names.

#### Architecture

When both cameras are enabled:
- **Normal Camera**: Publishes to `/cam_data` topic → streams as `browser-video` via Corelink
- **Thermal Camera**: Publishes to `/thermal_data` topic → streams as `browser-thermal-video` via Corelink
- **RosInterface**: Subscribes to both topics and forwards frames to their respective Corelink senders

Both cameras run in parallel without conflicts because they use:
- Separate ROS topics (`/cam_data` vs `/thermal_data`)
- Separate Corelink stream types (`browser-video` vs `browser-thermal-video`)
- Separate parameter names (see [Configuration Parameters](#configuration-parameters))

#### Prerequisites

1. **Both camera nodes enabled**: Ensure both nodes are enabled in `RobotControllerMain.cpp`:
   ```cpp
   auto camera_node = std::make_shared<CameraNode>();
   auto thermal_camera_node = std::make_shared<TempThermalNode>();
   executor.add_node(camera_node);
   executor.add_node(thermal_camera_node);
   ```

2. **Two camera inputs available**: You need either:
   - Two USB cameras (different `/dev/video*` devices)
   - Two network streams (different URLs/ports)
   - One USB camera + one network stream

#### Configuration Examples

**Scenario 1: Two Local USB Cameras**

Run both cameras from local USB devices:

```bash
ros2 run robot_controller corelink-controller --ros-args \
  -p local_cam:=true \
  -p cam_num:=0 \
  -p thermal_local_cam:=true \
  -p thermal_cam_num:=1
```

This configuration:
- Normal camera uses `/dev/video0`
- Thermal camera uses `/dev/video1`

**Finding Available Cameras:**

```bash
# List all video devices
ls -l /dev/video*

# Get detailed device information
v4l2-ctl --list-devices
```

**Scenario 2: One Local + One Remote Stream**

Use a local USB camera for normal video and a remote stream for thermal:

```bash
ros2 run robot_controller corelink-controller --ros-args \
  -p local_cam:=true \
  -p cam_num:=0 \
  -p thermal_local_cam:=false \
  -p thermal_url:=tcp://192.168.1.100:8081
```

**Setting up Remote Streams:**

For the thermal camera stream, you might use ffmpeg on another machine:

```bash
# On the remote machine with thermal camera
ffmpeg -i /dev/video0 -f mpegts tcp://0.0.0.0:8081?listen=1
```

**Scenario 3: Both Remote Streams**

Use network streams for both cameras:

```bash
ros2 run robot_controller corelink-controller --ros-args \
  -p local_cam:=false \
  -p url:=tcp://192.168.1.100:8080 \
  -p thermal_local_cam:=false \
  -p thermal_url:=tcp://192.168.1.100:8081
```

**Scenario 4: Using Environment Variables**

You can also use environment variables for remote streams:

```bash
export VIDEO_STREAM_URL="tcp://192.168.1.100:8080"
export THERMAL_STREAM_URL="tcp://192.168.1.100:8081"

ros2 run robot_controller corelink-controller --ros-args \
  -p local_cam:=false \
  -p thermal_local_cam:=false
```

#### Convenience Script

A helper script simplifies running both cameras:

```bash
# Basic usage - both cameras on default devices (video0)
./run-both-cameras.sh

# Specify different camera devices
# Normal camera on video0, thermal on video1
./run-both-cameras.sh 0 1

# Normal camera on video1, thermal on video2
./run-both-cameras.sh 1 2

# Both using remote streams
./run-both-cameras.sh remote
```

The script automatically:
- Sources the ROS workspace
- Configures both cameras with appropriate parameters
- Provides clear output about which cameras are being used

#### Parameter Summary

When running both cameras, use these parameter combinations:

| Normal Camera | Thermal Camera |
|--------------|----------------|
| `local_cam` | `thermal_local_cam` |
| `cam_num` | `thermal_cam_num` |
| `url` | `thermal_url` |

**Important:** Always use the `thermal_*` prefix for thermal camera parameters to avoid conflicts.

#### Verification

After starting both cameras, verify they're working:

```bash
# Check both topics are publishing
ros2 topic list | grep -E "(cam_data|thermal_data)"

# Check normal camera topic
ros2 topic hz /cam_data

# Check thermal camera topic
ros2 topic hz /thermal_data

# View normal camera frames (metadata)
ros2 topic echo /cam_data

# View thermal camera frames (metadata)
ros2 topic echo /thermal_data
```

In the frontend application, you should see:
- Normal video streams in `videoStreamList`
- Thermal video streams in `thermalVideoStreamList`
- Both streams rendering simultaneously in the UI

#### Troubleshooting Both Cameras

**Issue: Both cameras try to use the same device**

**Solution:** Ensure you're using different `cam_num` values:
```bash
-p cam_num:=0 -p thermal_cam_num:=1
```

**Issue: Only one camera appears in frontend**

**Solution:** 
- Check that both nodes are added to the executor in `RobotControllerMain.cpp`
- Verify both topics are publishing: `ros2 topic list`
- Check Corelink connection and sender creation logs

**Issue: Performance degradation with both cameras**

**Solution:**
- Reduce resolution for one or both cameras
- Use remote streams to offload processing
- Check CPU/network bandwidth: `htop` and `iftop`

---

## Configuration Parameters

### ROS Parameters

The thermal camera node uses **thermal-specific parameter names** to avoid conflicts with the normal camera node:

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `thermal_local_cam` | bool | `true` | Use local camera device (`true`) or remote stream (`false`) |
| `thermal_cam_num` | int | `0` | Camera device number (for local cameras) |
| `thermal_url` | string | `tcp://host.docker.internal:8081` | Stream URL (for remote streams) |

**Note:** These parameters are separate from the normal camera node parameters (`local_cam`, `cam_num`, `url`), allowing both cameras to be configured independently.

### Node Configuration

The thermal camera node is configured with:
- **Width:** 320 pixels (constructor parameter)
- **Height:** 240 pixels (constructor parameter)
- **Topic:** `/thermal_data`
- **QoS:** Sensor Data QoS (best effort)

### Corelink Integration

The thermal video stream is published to Corelink with:
- **Stream Type:** `browser-thermal-video`
- **Header Type:** `video` (same as regular video streams)
- **Encoding:** WebP format

---

## Verification and Testing

### Check ROS Topic

Verify that the thermal camera node is publishing data:

```bash
# List topics
ros2 topic list

# Check topic info
ros2 topic info /thermal_data

# Echo topic data (shows image metadata)
ros2 topic echo /thermal_data

# Check topic frequency
ros2 topic hz /thermal_data
```

**Expected Output:**
- Topic name: `/thermal_data`
- Type: `sensor_msgs/msg/Image`
- Publisher: `Thermal_Cam_Node`

### Check Camera Connection

If using a local camera, verify OpenCV can access it:

```bash
# Test with OpenCV Python (if available)
python3 -c "import cv2; cap = cv2.VideoCapture(0); print('Camera opened:', cap.isOpened()); cap.release()"
```

### Monitor Node Output

The thermal camera node prints status information:

```
Thermal Camera Node: local_cam=true, cam_num=0, url=tcp://host.docker.internal:8081
Opening thermal camera device: /dev/video0
```

### Check Corelink Stream

In the frontend application, verify:
1. Thermal video stream appears in `thermalVideoStreamList`
2. Stream is subscribed and receiving data
3. Video frames are rendered in the UI

Check browser console for logs:
- `[INIT] Subscribing to initial thermal video stream: <streamID>`
- `[RECEIVER] Subscribing to thermal video stream: <streamID>`
- `[DATA]` messages showing frame reception

---

## Integration with Corelink

### Architecture Flow

```
TempThermalNode → /thermal_data topic → RosInterface → Corelink → Frontend
```

1. **TempThermalNode** captures frames and publishes to `/thermal_data`
2. **RosInterface** subscribes to `/thermal_data` and forwards frames to Corelink
3. **Corelink** streams thermal video to connected clients
4. **Frontend** receives and displays thermal video streams

### Enabling Thermal Camera in Robot Controller

The thermal camera node is enabled in `RobotControllerMain.cpp`:

```cpp
auto thermal_camera_node = std::make_shared<TempThermalNode>();
executor.add_node(thermal_camera_node);
```

**Note:** When running both normal and thermal cameras, ensure both nodes are added to the executor.

### Corelink Sender Setup

The thermal video sender is created in `RosInterface`:

```cpp
corelink_.createThermalSender();
```

This creates a Corelink sender with stream type `browser-thermal-video`.

---

## Troubleshooting

### Camera Not Opening

**Error:** `Could not open thermal video stream!`

**Solutions:**
1. **Check device permissions:**
   ```bash
   ls -l /dev/video*
   sudo chmod 666 /dev/video0  # Replace with your device
   ```

2. **Verify camera device number:**
   ```bash
   v4l2-ctl --list-devices
   ```

3. **Check if device is in use:**
   ```bash
   lsof /dev/video0
   ```

4. **Try different backends:**
   - The node uses `cv::CAP_V4L2` for local cameras
   - Ensure V4L2 is available: `lsmod | grep video`

### No Data on Topic

**Symptom:** Topic exists but no messages are published

**Solutions:**
1. **Check node is running:**
   ```bash
   ros2 node list
   ros2 node info /Thermal_Cam_Node
   ```

2. **Verify camera is capturing frames:**
   - Check node output for errors
   - Ensure camera is not blocked or covered

3. **Check topic connection:**
   ```bash
   ros2 topic info /thermal_data --verbose
   ```

### Remote Stream Not Connecting

**Error:** Cannot connect to stream URL

**Solutions:**
1. **Verify stream is running:**
   ```bash
   # Test TCP connection
   telnet hostname port
   ```

2. **Check firewall settings:**
   ```bash
   sudo ufw status
   ```

3. **Verify URL format:**
   - TCP: `tcp://hostname:port`
   - Ensure no trailing slashes or paths

4. **Test with ffmpeg:**
   ```bash
   ffplay tcp://hostname:port
   ```

### Frontend Not Receiving Thermal Stream

**Symptom:** Backend publishes but frontend doesn't show stream

**Solutions:**
1. **Check Corelink connection:**
   - Verify Corelink server is running
   - Check network connectivity

2. **Verify stream type:**
   - Stream type should be `browser-thermal-video`
   - Check Corelink sender configuration

3. **Check frontend logs:**
   - Look for subscription errors
   - Verify `thermalVideoStreamList` is populated

4. **Verify ROS interface:**
   ```bash
   ros2 topic echo /thermal_data
   ```
   Ensure data is flowing through the ROS topic

### Performance Issues

**Symptom:** Low frame rate or dropped frames

**Solutions:**
1. **Reduce resolution** (modify constructor in `TempThermalNode.cpp`):
   ```cpp
   TempThermalNode(160, 120);  // Lower resolution
   ```

2. **Check CPU usage:**
   ```bash
   top -p $(pgrep -f corelink-controller)
   ```

3. **Verify network bandwidth** (for remote streams):
   ```bash
   iftop -i eth0
   ```

4. **Check ROS QoS settings:**
   - Current: Sensor Data QoS (best effort)
   - Consider adjusting if needed

---

## Example Usage Scenarios

### Scenario 1: USB Thermal Camera

```bash
# 1. Find camera device
v4l2-ctl --list-devices

# 2. Run thermal camera node
source ros_ws/install/setup.bash
ros2 run robot_controller corelink-controller --ros-args \
  -p local_cam:=true \
  -p cam_num:=0

# 3. Verify in another terminal
ros2 topic hz /thermal_data
```

### Scenario 2: Network Thermal Stream

```bash
# 1. Set up stream source (e.g., ffmpeg)
ffmpeg -i /dev/video0 -f mpegts tcp://0.0.0.0:8081?listen=1

# 2. Run thermal camera node
source ros_ws/install/setup.bash
ros2 run robot_controller corelink-controller --ros-args \
  -p local_cam:=false \
  -p url:=tcp://localhost:8081

# 3. Verify
ros2 topic echo /thermal_data
```

### Scenario 3: Docker Environment

```bash
# Inside Docker container
ros2 run robot_controller corelink-controller --ros-args \
  -p local_cam:=false \
  -p url:=tcp://host.docker.internal:8081
```

---

## Additional Resources

- [ROS 2 Documentation](https://docs.ros.org/)
- [OpenCV VideoCapture Documentation](https://docs.opencv.org/4.x/d8/dfe/classcv_1_1VideoCapture.html)
- [Corelink Documentation](../README.md) (if available)

---

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review ROS 2 and OpenCV logs
3. Verify hardware connections
4. Check network configuration (for remote streams)
