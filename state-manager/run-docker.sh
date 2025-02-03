#!/bin/bash

docker build -t robot .

if [[ "$1" = "run" ]]
then
    docker run --rm -it robot:latest
else 
    docker run --rm -it robot:latest bash
fi

docker image prune -f