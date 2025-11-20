#!/bin/bash

tmux new-session -d -s robot
tmux send-keys -t robot "source ./install/setup.bash" C-m
tmux send-keys -t robot "ros2 run robot_controller corelink-controller" C-m

tmux split-window -h -t robot
tmux send-keys -t robot:0.1 "source ./install/setup.bash" C-m
tmux send-keys -t robot:0.1 "ros2 run robot_controller motor-controller" C-m
tmux attach -t robot