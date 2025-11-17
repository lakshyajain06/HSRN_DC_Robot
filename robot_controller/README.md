# Robot Controller

The robot controller is run using a docker file

To run the code:

To run the docker image run the following in the robot_controller directory:

```shell
$ ./run-docker.sh
```

Then build the ros package:

```shell
$ ./ros-build.sh interface
$ ./ros-build.sh controller
```

Then to run the corelink node:

```shell
$ . ros_ws/install/setup.bash
$ ros2 run robot_controller robot-controller
```

To run the motor node:

```shell
$ . ros_ws/install/setup.bash
$ ros2 run robot_controller motor-node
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
