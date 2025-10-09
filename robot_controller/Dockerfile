FROM ros:humble

RUN apt-get update && apt-get install -y locales && rm -rf /var/lib/apt/lists/* \
    && localedef -i en_US -c -f UTF-8 -A /usr/share/locale/locale.alias en_US.UTF-8

ENV LANG=en_US.utf8

RUN apt-get update && \
    apt-get install -y python3-pip git openssl libssl-dev build-essential libserial-dev && \
    rm -rf /var/lib/apt/lists/* && \
    git clone https://dev.hsrn.nyu.edu/corelink/corelink-client.git /robot/corelink-client && \
    git clone https://dev.hsrn.nyu.edu/corelink/external-dependencies.git /robot/external-dependencies && \
# cloning branch of stable 4.3 version 
    git clone --single-branch --branch v4.3-stable https://github.com/warmcat/libwebsockets.git /robot/external-dependencies/cpp/libwebsockets && \
    apt-get upgrade && \
    apt-get update

#install and compile newest version of libwebsockets
RUN mkdir /robot/external-dependencies/cpp/libwebsockets/build && \
    cd /robot/external-dependencies/cpp/libwebsockets/build && \
    cmake .. && \
    make && \
    sudo make install && \
    ldconfig

#edit corelink library
RUN echo '#include <cstring> ' | cat - /robot/corelink-client/cpp/include/core/corelink_network_constants.hpp > temp && mv temp /robot/corelink-client/cpp/include/core/corelink_network_constants.hpp
COPY setup/corelink_client_connection_info.hpp /robot/corelink-client/cpp/include/core/corelink_client_connection_info.hpp
COPY setup/corelink_client_request_response_handlers.hpp /robot/corelink-client/cpp/include/core/corelink_client_request_response_handlers.hpp

#set up cmake directories
ARG ARCH=x86_64-linux-gnu
RUN if [ "$(uname -m)" = "aarch64" ]; then ARCH=aarch64-linux-gnu; fi

RUN echo "set(CMAKE_CXX_STANDARD 20)\n \
    set(CORELINK_LWS_ROOT \"/usr/locale\")\n \
    set(CORELINK_LWS_INCLUDE_PATH \"${CORELINK_LWS_ROOT}/include\")\n \
    set(CORELINK_LWS_LIB_PATH \"${CORELINK_LWS_ROOT}/lib\")\n \
    set(CORELINK_OPENSSL_ROOT \"/usr\")\n \
    set(CORELINK_OPENSSL_INCLUDE_PATH \"${CORELINK_OPENSSL_ROOT}/include/openssl\")\n \
    set(CORELINK_OPENSSL_LIB_PATH \"${CORELINK_OPENSSL_ROOT}/lib/ARCH\")\n \
    set(CORELINK_OPENSSL_BIN_PATH \"${CORELINK_OPENSSL_ROOT}/bin\")\n \
    set(CORELINK_CPP_INC_PATH \"/robot/corelink-client/cpp/include/\") \n \
    set(CORELINK_CPP_LIB_PATH \"/robot/corelink-client/cpp/build/\") \n \
    set(CORELINK_ASIO_CPP_PATH \"/robot/external-dependencies/cpp/asio-cpp/v1.24.0\")\n \
    set(CORELINK_RAPID_JSON_CPP_PATH \"/robot/external-dependencies/cpp\")\n "> /robot/corelink-client/cpp/CMakeListsUser.txt

# build corelink client
RUN cd /robot/corelink-client/cpp && \
    mkdir build && \
    cd build && \
    cmake .. && \
    make

# setup package for all interfaces (.msg files and .srv files)
RUN mkdir -p /robot/ros_ws/src && \
    cd /robot/ros_ws/src && \
    bash -c "source /opt/ros/humble/setup.bash && ros2 pkg create --build-type ament_cmake --license Apache-2.0 robot_controller_interfaces"

# COPY interface_pkg_files /robot/ros_ws/src/robot_controller_interfaces/


WORKDIR /robot/ros_ws
# RUN bash -c "source /opt/ros/humble/setup.bash && \
#     rosdep install -i --from-path src --rosdistro humble -y && \
#     colcon build --packages-select robot_controller_interfaces"


#setup package for robot controller
RUN cd /robot/ros_ws/src && \
    bash -c "source /opt/ros/humble/setup.bash && ros2 pkg create --build-type ament_cmake --license Apache-2.0 robot_controller"

# COPY controller_pkg_files/src /robot/ros_ws/src/robot_controller/src
# COPY controller_pkg_files/include /robot/ros_ws/src/robot_controller/include/robot_controller

# COPY controller_pkg_files/CMakeLists.txt /robot/ros_ws/src/robot_controller/CMakeLists.txt
# COPY controller_pkg_files/package.xml /robot/ros_ws/src/robot_controller/package.xml

# COPY .env /robot/ros_ws/src/robot_controller/.env

COPY ros-build.sh /robot/ros-build.sh
RUN chmod +x /robot/ros-build.sh

WORKDIR /robot
# RUN bash -c "source /opt/ros/humble/setup.bash && \
# rosdep install -i --from-path src --rosdistro humble -y && \
# colcon build --packages-select robot_controller"

