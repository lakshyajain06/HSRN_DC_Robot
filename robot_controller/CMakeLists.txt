####
# Author : Sarthak Tickoo (NYU IT HSRN)
####

# specify the minimum cmake version required.
cmake_minimum_required(VERSION 3.1)

# specify project details. this is not fixed, and will change in the future.
project(corelink-tests VERSION 0.1.0
        LANGUAGES C CXX)

# specify the path to the corelink client library
if (EXISTS "/robot/corelink-client/cpp/CMakeListsUser.txt")
    include("/robot/corelink-client/cpp/CMakeListsUser.txt")
endif ()

# we use C++11 as a minimum. The client has been compiled with C++ 11, 14 and 17 with warning set as errors.
# It is being made more robust cross platform as we speak
set(CMAKE_CXX_STANDARD_REQUIRED True)
# specify the target name as a variable
set(APP robot-controller)
# prepare the target for build
add_executable(${APP} testDocker.cpp)

# force treatment of warnings as errors. this saves lives. trust me.
# target_compile_options(${APP} PRIVATE
#         $<$<CXX_COMPILER_ID:MSVC>:/W4 /WX>
#         $<$<NOT:$<CXX_COMPILER_ID:MSVC>>:-Wall -Wextra -Wpedantic -Werror -Wno-deprecated-declarations>
# )

target_compile_definitions(${APP} PUBLIC
        CORELINK_USE_TCP
        CORELINK_USE_UDP
        CORELINK_USE_CONCURRENT_COUNTER
        CORELINK_USE_CONCURRENT_QUEUE
        CORELINK_ENABLE_STRING_UTIL_FUNCTIONS
)

# Add the include paths that are needed
target_include_directories(${APP}
        PUBLIC "${PROJECT_SOURCE_DIR}"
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