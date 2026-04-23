# Robot Controller

This repository contains the code for the robot controller, which can be run either in a **Docker container** or **locally** on Ubuntu 22.04.

---

## Table of Contents

1. [Setup Environment](#setup-environment)

   * [Docker](#docker)
   * [Local (Ubuntu 22.04)](#local-ubuntu-2204)
2. [Running the Controller](#running-the-controller)

   * [Build ROS Packages](#build-ros-packages)
   * [Run All Nodes](#run-all-nodes)
   * [Run Nodes Individually](#run-nodes-individually)
   * [Camera Arguments](#camera-arguments)

3. [Forward Camera Stream to Port](*forward-camera-stream-to-port)

---

## Setup Environment

### Docker

1. Clone this repository and navigate to the `robot_controller` directory.

2. Run the Docker container:

   ```bash
   ./run-docker.sh
   ```

   This will open a container with the pre-built image.

3. If you have modified the Dockerfile and want to rebuild the image, run:

   ```bash
   ./run-docker.sh build
   ```

---

### Local (Ubuntu 22.04)

**Warning:** The motor node will throw an error unless `/dev/ttyS0` is available and corresponds to the UART pins. You can ignore if you don't require the motor node for testing

1. Install **ROS Humble** following the [official Humble installation guide](https://docs.ros.org/en/humble/Installation.html).
2. Clone the repository and navigate to the `robot_controller` directory.
3. Install and build the required libraries:

   ```bash
   ./setup.sh
   ```
<!-- 4. At the moment, opencv is not included in the setup script so you must manually install them. Additionally set environment as shown below:

   ```bash
   export OpenCV_DIR=/usr/lib/x86_64-linux-gnu/cmake/opencv4
   export PKG_CONFIG_PATH=/usr/lib/x86_64-linux-gnu/pkgconfig:$PKG_CONFIG_PATH
   export LD_LIBRARY_PATH=/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
 -->


---

## Running the Controller

### Build ROS Packages

To build **all ROS packages**:

```bash
./ros-build.sh all
```

To build a **specific ROS package**:

```bash
./ros-build.sh interface
./ros-build.sh controller
```

---

### Run All Nodes

After building the packages, run all nodes with:

```bash
./run-controller.sh
```

---

### Run Nodes Individually

1. Source the ROS workspace:

   ```bash
   source ros_ws/install/setup.bash
   ```
2. Run the desired package and script:

   ```bash
   ros2 run <desired_package> <desired_script> <arguments>
   ```

### Camera Arguments
Docker:

When running the camera node in docker, you need to first forward your camera stream to a port (see steps for ffmpeg in Forward Camera Stream to Port section)

With the stream running, you need to tell the Camera node 1, you are not finding a local device, and 2, the url of the stream. We pass this information throught the ros_args when running the corelink_controller script (this is what instantiates the camera node)

```bash
ros2 run robot_controller corelink-controller --ros-args -p local_cam:=false -p cam_num:=0 -p url:=tcp://host.docker.internal:8080
```

If any of these arguments are not passed in, they will default to the following:
- local_cam: true
- cam_num: 0
- url: tcp://host.docker.internal:8080

When local_cam is true, opencv will open the device using cam_num. When false, opencv opens the device using url.

---

# Forward Camera Stream to Port:

Disclaimer: this is the setup directions only for mac os. I do not have access to a windows or linux machine so I do not have a setup for those.

## Prerequisites

- ffmpeg (Mac)

## How to Run

1.  Find camera's device index with ffmpeg command, which lists out index's with corresponding devices

    ```shell
    $ ffmpeg -f avfoundation -list_devices true -i ""

    ```

    **example output**

    ```shell
    [AVFoundation indev @ 0x1459215d0] AVFoundation video devices:
    [AVFoundation indev @ 0x1459215d0] [0] MacBook Air Camera
    [AVFoundation indev @ 0x1459215d0] [1] Yourname Iphone 7 Camera
    [AVFoundation indev @ 0x1459215d0] [2] MacBook Air Desk View Camera
    ...
    ```

2.  Use device index and plug it into this [INSERT DEVICE INDEX HERE] as a string. Make sure to START STREAM PRIOR TO STARTING DOCKER ROS NODE:

    ```shell
    ffmpeg -f avfoundation -framerate 30 -pixel_format uyvy422 -video_size 640x480 -i "0" \
           -f mpegts -codec:v libx264 -preset ultrafast -profile:v baseline -level 3.0 \
           -b:v 1000k -maxrate 1200k -bufsize 2000k \
           -g 10 -keyint_min 10 -sc_threshold 0 \
           -tune zerolatency -x264opts "nal-hrd=cbr:force-cfr=1" \
           -pix_fmt yuv420p \
           "tcp://0.0.0.0:8080?listen=1"
    ```

3.  After you've got your ffmpeg camera stream going, you should be able to run the corelink_interface script with the instructions above and see the camera feed on the dashboard. 


    ```shell
    $ docker compose up --build
    $ ./run-docker
    $ ./ros-build.sh interface && ./ros-build.sh controller && . ros_ws/install/setup.bash && ros2 run robot_controller corelink-controller
    ```
# Forward Audio Stream:
1. In the mac terminal, first find your specified output device by running:
    ```
   ffmpeg -f avfoundation -list_devices true -i "" 
   ```
2. Once you have figured that out, run:
    ```
    ffmpeg -f avfoundation -i ":[audio_device_number]" -f s16le -ar 48000 -ac 1 "tcp://0.0.0.0:8081?listen=1"
   ```
   while changing the [audio_device_number] to your corresponding audio device.
2. Next, build the audio files:
    ```
   ./ros-build.sh all
   ./run-controller.sh
   ```
3. Then run the audio node.
    ```
   ros2 run robot_controller corelink-controller --audio-only
   ```
4. To test with the robot camera mic, run this instead:
   ```
   ros2 run robot_controller corelink-controller --audio-only --ros-args -p capture_mode:="mic"
   ```
   