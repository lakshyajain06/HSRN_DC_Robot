FROM ros:humble

RUN apt-get update && apt-get install -y locales && rm -rf /var/lib/apt/lists/* \
    && localedef -i en_US -c -f UTF-8 -A /usr/share/locale/locale.alias en_US.UTF-8

ENV LANG=en_US.utf8

# Install system dependencies and OpenCV in separate layer for better caching
RUN apt-get update && \
    apt-get install -y \
        python3-pip \
        git \
        openssl \
        libssl-dev \
        build-essential \
        libserial-dev \
        tmux \
        pkg-config \
        cmake \
        wget \
        unzip \
        && rm -rf /var/lib/apt/lists/*

# Install OpenCV and its dependencies
RUN apt-get update && \
    apt-get install -y \
        libopencv-dev \
        libopencv-contrib-dev \
        libopencv-core-dev \
        libopencv-imgproc-dev \
        libopencv-imgcodecs-dev \
        libopencv-videoio-dev \
        libopencv-highgui-dev \
        libopencv-calib3d-dev \
        libopencv-features2d-dev \
        libopencv-objdetect-dev \
        libopencv-video-dev \
        libopencv-flann-dev \
        libopencv-ml-dev \
        libgtk-3-dev \
        libavcodec-dev \
        libavformat-dev \
        libswscale-dev \
        libv4l-dev \
        libxvidcore-dev \
        libx264-dev \
        libjpeg-dev \
        libpng-dev \
        libtiff-dev \
        libatlas-base-dev \
        && rm -rf /var/lib/apt/lists/*

# Verify OpenCV installation
RUN pkg-config --modversion opencv4 && \
    pkg-config --cflags opencv4 && \
    pkg-config --libs opencv4 && \
    echo "OpenCV installed successfully"

# Clone dependencies
RUN git clone https://dev.hsrn.nyu.edu/corelink/corelink-client.git /robot/corelink-client && \
    git clone https://dev.hsrn.nyu.edu/corelink/external-dependencies.git /robot/external-dependencies && \
    git clone --single-branch --branch v4.3-stable https://github.com/warmcat/libwebsockets.git /robot/external-dependencies/cpp/libwebsockets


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
<<<<<<< HEAD
RUN mkdir -p /robot/robot_controller
=======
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

# Set OpenCV environment variables for easier discovery
ENV OpenCV_DIR=/usr/lib/x86_64-linux-gnu/cmake/opencv4
ENV PKG_CONFIG_PATH=/usr/lib/x86_64-linux-gnu/pkgconfig:$PKG_CONFIG_PATH
ENV LD_LIBRARY_PATH=/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH

WORKDIR /robot
# RUN bash -c "source /opt/ros/humble/setup.bash && \
# rosdep install -i --from-path src --rosdistro humble -y && \
# colcon build --packages-select robot_controller"
>>>>>>> 86e67d4 (config: add opencv dependency to cmake and dockerfile)
