#!/bin/bash

# Script to run both normal and thermal cameras with different inputs
# Usage examples:
#   ./run-both-cameras.sh                    # Both use default local cameras (device 0)
#   ./run-both-cameras.sh 0 1                # Normal camera on /dev/video0, thermal on /dev/video1
#   ./run-both-cameras.sh remote             # Both use remote streams

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Source the ROS workspace
if [ -f "./ros_ws/install/setup.bash" ]; then
    source ./ros_ws/install/setup.bash
elif [ -f "./install/setup.bash" ]; then
    source ./install/setup.bash
else
    echo "Error: Could not find ROS workspace setup.bash"
    echo "Please run: ./ros-build.sh controller"
    exit 1
fi

# Parse arguments
NORMAL_CAM=${1:-0}      # Default to device 0
THERMAL_CAM=${2:-0}      # Default to device 0
MODE=${1:-local}         # Default to local

if [ "$MODE" == "remote" ]; then
    echo "=========================================="
    echo "Running both cameras with remote streams"
    echo "=========================================="
    echo "Normal camera URL: tcp://host.docker.internal:8080"
    echo "Thermal camera URL: tcp://host.docker.internal:8081"
    echo ""
    echo "Make sure both streams are running before starting!"
    echo ""
    
    ros2 run robot_controller corelink-controller --ros-args \
      -p local_cam:=false \
      -p url:=tcp://host.docker.internal:8080 \
      -p thermal_local_cam:=false \
      -p thermal_url:=tcp://host.docker.internal:8081
else
    echo "=========================================="
    echo "Running both cameras with local devices"
    echo "=========================================="
    echo "Normal camera: /dev/video${NORMAL_CAM}"
    echo "Thermal camera: /dev/video${THERMAL_CAM}"
    echo ""
    
    ros2 run robot_controller corelink-controller --ros-args \
      -p local_cam:=true \
      -p cam_num:=${NORMAL_CAM} \
      -p thermal_local_cam:=true \
      -p thermal_cam_num:=${THERMAL_CAM}
fi
