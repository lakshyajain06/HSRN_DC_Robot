#!/bin/bash

if [[ "$1" = "build" ]]
then
    docker compose -p robot build
    docker image prune -f
else
    chmod +x ros-build.sh
    chmod +x run-controller.sh
    docker compose -p robot run --rm robot_controller bash
fi
