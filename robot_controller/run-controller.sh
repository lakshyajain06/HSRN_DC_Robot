#!/bin/sh

tmux new-session -d -s robot
tmux send-keys -t robot "source ./install/setup.bash" C-m
tmux send-keys -t robot "ros2 run rclcpp_components component_container --ros-args -r __node:=CorelinkContainer" C-m

tmux split-window -h -t robot
tmux send-keys -t robot:0.1 "source ./install/setup.bash" C-m
tmux send-keys -t robot:0.1 "ros2 component load /CorelinkContainer robot_controller RosInterface --ros-args --extra-argument "use-intra-process-comms:=true"" C-m
tmux send-keys -t robot:0.1 "ros2 component load /CorelinkContainer image_tools cam2img --ros-args --extra-argument "use-intra-process-comms:=true"" C-m
tmux send-keys -t robot:0.1 "ros2 run robot_controller motor-controller" C-m
tmux attach -t robot
