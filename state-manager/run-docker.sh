#!/bin/bash

if [[ "$1" = "prune" ]]
then
    docker image prune -f
else 
    docker build -t robot .

    if [[ "$1" = "run" ]]
    then
        docker run --rm -it robot:latest
    else 
        docker run --rm -it robot:latest bash
    fi
fi