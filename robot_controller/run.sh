# Author: Sarthak Tickoo
# This is a test script for me and perhaps a template for you how to run and execute CMAKE statements
# To be able to run this you need to grant it permissions.
# Run the following on your shell before you run this script
# chmod u=rwx,g=rx,o=r ./run.sh

# Set the cert path. These paths will obviously be very different for you. Please set these for yourself,
# but DO NOT CHECK IT IN

BUILD_DIR="corelink-build"
# CERT_PATH=~/work/hsrn/corelink/repos/corelink/config/ca-crt.pem

CPP_COMPILER="/usr/bin/g++"
C_COMPILER="/usr/bin/gcc"

rm -rf $BUILD_DIR

cmake -B $BUILD_DIR -S . -DCMAKE_CXX_COMPILER=$CPP_COMPILER -DCMAKE_C_COMPILER=$C_COMPILER

cmake --build $BUILD_DIR
# if [[ "$1" = "run" ]]
# then
#     /robot/$BUILD_DIR/robot-controller
# fi

