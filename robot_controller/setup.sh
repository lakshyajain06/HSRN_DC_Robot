#!/bin/sh

START_DIR=$(pwd)


apt-get update && apt-get install -y locales && rm -rf /var/lib/apt/lists/* \
    && localedef -i en_US -c -f UTF-8 -A /usr/share/locale/locale.alias en_US.UTF-8

export LANG=en_US.utf8

apt-get update && \
apt-get upgrade && \
apt-get install -y python3-pip git openssl libssl-dev build-essential libserial-dev tmux ros-humble-image-tools && \
[ ! -d /robot/corelink-client ] && git clone https://dev.hsrn.nyu.edu/corelink/corelink-client.git /robot/corelink-client && \
[ ! -d /robot/external-dependencies ] && git clone https://dev.hsrn.nyu.edu/corelink/external-dependencies.git /robot/external-dependencies && \
git clone --single-branch --branch v4.3-stable https://github.com/warmcat/libwebsockets.git /robot/external-dependencies/cpp/libwebsockets && \

#install and compile newest version of libwebsockets
mkdir -p /robot/external-dependencies/cpp/libwebsockets/build && \
cd /robot/external-dependencies/cpp/libwebsockets/build && \
cmake .. && \
make && \
make install && \
ldconfig

cd "$START_DIR"
echo '#include <cstring> ' | cat - /robot/corelink-client/cpp/include/core/corelink_network_constants.hpp > temp && mv temp /robot/corelink-client/cpp/include/core/corelink_network_constants.hpp
cp setup/corelink_client_connection_info.hpp /robot/corelink-client/cpp/include/core/corelink_client_connection_info.hpp
cp setup/corelink_client_request_response_handlers.hpp /robot/corelink-client/cpp/include/core/corelink_client_request_response_handlers.hpp

ARCH=x86_64-linux-gnu

# check architecture
if [ "$(uname -m)" = "aarch64" ]; then
    ARCH=aarch64-linux-gnu
fi

cat <<EOL > /robot/corelink-client/cpp/CMakeListsUser.txt
set(CMAKE_CXX_STANDARD 20)
set(CORELINK_LWS_ROOT "/usr/locale")
set(CORELINK_LWS_INCLUDE_PATH "${CORELINK_LWS_ROOT}/include")
set(CORELINK_LWS_LIB_PATH "${CORELINK_LWS_ROOT}/lib")
set(CORELINK_OPENSSL_ROOT "/usr")
set(CORELINK_OPENSSL_INCLUDE_PATH "${CORELINK_OPENSSL_ROOT}/include/openssl")
set(CORELINK_OPENSSL_LIB_PATH "${CORELINK_OPENSSL_ROOT}/lib/ARCH")
set(CORELINK_OPENSSL_BIN_PATH "${CORELINK_OPENSSL_ROOT}/bin")
set(CORELINK_CPP_INC_PATH "/robot/corelink-client/cpp/include/")
set(CORELINK_CPP_LIB_PATH "/robot/corelink-client/cpp/build/")
set(CORELINK_ASIO_CPP_PATH "/robot/external-dependencies/cpp/asio-cpp/v1.24.0")
set(CORELINK_RAPID_JSON_CPP_PATH "/robot/external-dependencies/cpp")
EOL

cd /robot/corelink-client/cpp && \
mkdir -p build && \
cd build && \
cmake .. && \
make
