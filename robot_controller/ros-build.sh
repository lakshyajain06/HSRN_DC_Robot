#!/bin/bash

cd /robot/ros_ws

rosdep install -i --from-path src --rosdistro humble -y

if [[ "$1" = "all" ]]
then
    colcon build --packages-select robot_controller
    colcon build --packages-select robot_controller_interfaces
elif [[ "$1" = "controller" ]]
then
    colcon build --packages-select robot_controller
elif [[ "$1" = "interface" ]]
then
    colcon build --packages-select robot_controller_interfaces
else
    echo "Invalid argument. Use 'controller' or 'interface'."
fi
