if [[ "$1" = "build" ]]
then
    docker compose -p robot build
    docker image prune -f
else
    docker compose -p robot run --rm robot_controller bash
fi
