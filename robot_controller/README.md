# Robot Controller
The robot controller is run using a docker file

To run the code:

To run the docker image run the following in the robot_controller directory:
``` shell
$ ./run-docker.sh
```
Then build the ros package:
``` shell
$ ./ros-build.sh interface
$ ./ros-build.sh controller
```
Then to run the corelink node:
``` shell
$ . ros_ws/install/setup.bash
$ ros2 run robot_controller robot-controller
```
To run the motor node:
``` shell
$ . ros_ws/install/setup.bash
$ ros2 run robot_controller motor-node
```