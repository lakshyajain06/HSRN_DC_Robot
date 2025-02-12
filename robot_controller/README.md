# Robot Controller
The robot controller is run using a docker file

To run the code:

To run the docker image run the following in the robot_controller directory:
``` shell
$ docker build -t robot_controller .
$ docker run -it --net=host robot_controller
```
To run the script in the image:
``` shell
$ source /robot/ros_ws/install/setup.bash
$ ros2 run robot_controller robot-controller
```
