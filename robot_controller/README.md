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
   ros2 run <desired_package> <desired_script>
   ```
# Init Video Sender (Using Laptop Webcam):

Disclaimer: this is the setup directions only for mac os. I do not have access to a windows or linux machine so I do not have a setup for those.

## Prerequisites

- ffmpeg (Mac)
- opencv (should be installed within docker container)

## How to Run

1.  Run frontend robot-interface-app

    ```shell
    $ cd robot-interface-app
    $ npm install
    $ npm run start
    ```

2.  Follow login UI and create a meeting with Chalktalk

3.  Find camera's device index with ffmpeg command, which lists out index's with corresponding devices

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

4.  Use device index and plug it into this [INSERT DEVICE INDEX HERE] as a string. Make sure to START STREAM PRIOR TO STARTING DOCKER ROS NODE:

    ```shell
    ffmpeg -f avfoundation -framerate 30 -pixel_format uyvy422 -video_size 640x480 -i "0" \
           -f mpegts -codec:v libx264 -preset ultrafast -profile:v baseline -level 3.0 \
           -b:v 1000k -maxrate 1200k -bufsize 2000k \
           -g 10 -keyint_min 10 -sc_threshold 0 \
           -tune zerolatency -x264opts "nal-hrd=cbr:force-cfr=1" \
           -pix_fmt yuv420p \
           "tcp://0.0.0.0:8080?listen=1"
    ```

5.  After you've got your ffmpeg camera stream going, you should be able to run these cmds below to start the sender, which will start sending to the frontend react application. 


    ```shell
    $ docker compose up --build
    $ ./run-docker
    $ ./ros-build.sh interface && ./ros-build.sh controller && . ros_ws/install/setup.bash && ros2 run robot_controller robot-controller && ros2 run robot_controller robot-controller
    ```

    **example output**

    ```shell
    Connecting to TCP video stream...

    Connecting to TCP video stream: tcp://host.docker.internal:8080
    Stream properties - Width: 1080, Height: 1920, FPS: 2e+06
    Video streaming thread started
    Video Stream: Frame #1 sent to frontend - Size: 274 bytes, Channel: 16215833568961521504
    Video Stream: Frame #2 sent to frontend - Size: 274 bytes, Channel: 16215833568961521504
    ```