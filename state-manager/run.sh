#!/bin/bash

# Change to the directory where the script is located
cd "$(dirname "$0")"
echo "Working in $(pwd)"

BUILD_DIR="manager-build"

CPP_COMPILER="/usr/bin/g++"
C_COMPILER="/usr/bin/gcc"

rm -rf $BUILD_DIR

cmake -B $BUILD_DIR -S . -DCMAKE_CXX_COMPILER=$CPP_COMPILER -DCMAKE_C_COMPILER=$C_COMPILER

cmake --build $BUILD_DIR

if [[ "$1" = "build-only" ]]
then
    echo "Build complete."
else
    ./$BUILD_DIR/state-manager
fi

