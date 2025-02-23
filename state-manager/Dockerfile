FROM debian:bookworm

RUN apt-get update && apt-get install -y locales && rm -rf /var/lib/apt/lists/* \
    && localedef -i en_US -c -f UTF-8 -A /usr/share/locale/locale.alias en_US.UTF-8

ENV LANG=en_US.utf8

RUN apt-get update && \
    apt-get install -y python3 python3-pip git openssl libssl-dev libwebsockets-dev wget build-essential cmake && \
    # Install gdb for development
    apt-get install -y gdb curl && \
    rm -rf /var/lib/apt/lists/* && \
    git clone https://dev.hsrn.nyu.edu/corelink/corelink-client.git /robot/corelink-client && \
    git clone https://dev.hsrn.nyu.edu/corelink/external-dependencies.git /robot/external-dependencies && \
    apt-get upgrade && \
    apt-get update

# RUN wget https://github.com/Kitware/CMake/releases/download/v3.20.0/cmake-3.20.0.tar.gz && \
#     tar -zxvf cmake-3.20.0.tar.gz && \
#     cd cmake-3.20.0 && \
#     ./bootstrap && \
#     make && \
#     make install && \
#     cd .. && \
#     rm -rf cmake-3.20.0 cmake-3.20.0.tar.gz

RUN echo '#include <cstring> ' | cat - /robot/corelink-client/cpp/include/core/corelink_network_constants.hpp > temp && mv temp /robot/corelink-client/cpp/include/core/corelink_network_constants.hpp

ARG ARCH=x86_64-linux-gnu
RUN if [ "$(uname -m)" = "aarch64" ]; then ARCH=aarch64-linux-gnu; fi

RUN echo "set(CMAKE_CXX_STANDARD 17)\n \
          set(CORELINK_LWS_ROOT \"/usr\")\n \
          set(CORELINK_LWS_INCLUDE_PATH \"${CORELINK_LWS_ROOT}/include/libwebsockets\")\n \
          set(CORELINK_LWS_LIB_PATH \"${CORELINK_LWS_ROOT}/lib/{ARCH}\")\n \
          set(CORELINK_OPENSSL_ROOT \"/usr\")\n \
          set(CORELINK_OPENSSL_INCLUDE_PATH \"${CORELINK_OPENSSL_ROOT}/include/openssl\")\n \
          set(CORELINK_OPENSSL_LIB_PATH \"${CORELINK_OPENSSL_ROOT}/lib/{ARCH}\")\n \
          set(CORELINK_OPENSSL_BIN_PATH \"${CORELINK_OPENSSL_ROOT}/bin\")\n \
          set(CORELINK_CPP_INC_PATH \"/robot/corelink-client/cpp/include/\") \n \
          set(CORELINK_CPP_LIB_PATH \"/robot/corelink-client/cpp/build/\") \n \
          set(CORELINK_ASIO_CPP_PATH \"/robot/external-dependencies/cpp/asio-cpp/v1.24.0\")\n \
          set(CORELINK_RAPID_JSON_CPP_PATH \"/robot/external-dependencies/cpp\")\n "> /robot/corelink-client/cpp/CMakeListsUser.txt

RUN cd /robot/corelink-client/cpp && \
    mkdir build && \
    cd build && \
    cmake .. && \
    make

COPY src/ robot/src
COPY .ENV /robot/.ENV
COPY CMakeLists.txt /robot/CMakeLists.txt
COPY run.sh /robot/run.sh

EXPOSE 20010
EXPOSE 20011
EXPOSE 20012
EXPOSE 20013

RUN echo '#!/bin/bash' | cat - /robot/run.sh > temp && mv temp /robot/run.sh
# Remove Windows line endings
RUN if [ "$(uname -m)" = "x86_64" ]; then sed -i 's/\r$//' /robot/run.sh; fi
RUN chmod +x /robot/run.sh

CMD ["/robot/run.sh", "run"]
