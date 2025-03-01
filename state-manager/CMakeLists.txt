####
# Author : Sarthak Tickoo (NYU IT HSRN)
####

# specify the minimum cmake version required.
cmake_minimum_required(VERSION 3.21)

project(dc-robot-state-mgmt VERSION 0.1.0
        LANGUAGES C CXX)

if (EXISTS "${PROJECT_SOURCE_DIR}/corelink-client/cpp/CMakeListsUser.txt")
    include("${PROJECT_SOURCE_DIR}/corelink-client/cpp/CMakeListsUser.txt")
endif ()


set(CMAKE_CXX_STANDARD_REQUIRED True)

set(APP state-manager)
file(GLOB SRC_FILES "${PROJECT_SOURCE_DIR}/src/*.cpp")
add_executable(${APP} ${SRC_FILES})

if (EXISTS "${PROJECT_SOURCE_DIR}/cmake.env")
    include("${PROJECT_SOURCE_DIR}/cmake.env")
    target_compile_definitions(${APP} PRIVATE 
        HOST_IP="${HOST_IP}"
        USERNAME="${USERNAME}"
        PASSWORD="${PASSWORD}"
        )
endif ()

# force treatment of warnings as errors. this saves lives. trust me.
target_compile_options(${APP} PRIVATE
        $<$<CXX_COMPILER_ID:MSVC>:/W4 /WX>
        $<$<NOT:$<CXX_COMPILER_ID:MSVC>>:-Wall -Wextra -Wpedantic -Werror -Wno-deprecated-declarations 
        -Wno-unused-parameter>  # ignore unused parameter warnings
)

target_compile_definitions(${APP} PUBLIC
        CORELINK_USE_TCP
        CORELINK_USE_CONCURRENT_COUNTER
        CORELINK_USE_CONCURRENT_QUEUE
        CORELINK_ENABLE_STRING_UTIL_FUNCTIONS
)

# Add the include paths that are needed
target_include_directories(${APP}
        PUBLIC "${PROJECT_SOURCE_DIR}/src/headers"
        PUBLIC "${CORELINK_CPP_INC_PATH}"
        PUBLIC "${CORELINK_ASIO_CPP_PATH}"
        PUBLIC "${CORELINK_RAPID_JSON_CPP_PATH}"
        PUBLIC "${CORELINK_LWS_INCLUDE_PATH}"
        PUBLIC "${CORELINK_OPENSSL_INCLUDE_PATH}"
)

# Add the paths for libraries to be linked
target_link_directories(${APP}
        PUBLIC "${CORELINK_CPP_LIB_PATH}"
        PUBLIC "${CORELINK_LWS_LIB_PATH}"
        PUBLIC "${CORELINK_OPENSSL_LIB_PATH}"
        PUBLIC "${CORELINK_OPENSSL_BIN_PATH}"
)
# set the dynamic library extension and prefix. This is dumb but works for now.
set(DYNA_LIB_EXT so)
set(LWS_PREFIX lib)
if (APPLE)
    set(DYNA_LIB_EXT dylib)
endif (APPLE)
if (WIN32)
    set(DYNA_LIB_EXT dll)
    set(LWS_PREFIX "")
endif (WIN32)
# specify which libraries need to be linked against our target
target_link_libraries(${APP} libcorelinkclient.${DYNA_LIB_EXT} ${LWS_PREFIX}websockets.${DYNA_LIB_EXT} libssl.${DYNA_LIB_EXT} libcrypto.${DYNA_LIB_EXT})