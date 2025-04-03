cmake_minimum_required(VERSION 3.8)
project(robot_controller)

if (EXISTS "/robot/corelink-client/cpp/CMakeListsUser.txt")
    include("/robot/corelink-client/cpp/CMakeListsUser.txt")
endif ()

# Default to C++14
if(NOT CMAKE_CXX_STANDARD)
  set(CMAKE_CXX_STANDARD 14)
endif()

if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
  add_compile_options(-Wall -Wextra -Wpedantic)
endif()

find_package(ament_cmake REQUIRED)
find_package(rclcpp REQUIRED)
find_package(geometry_msgs REQUIRED)
find_package(robot_controller_interfaces REQUIRED)

set(APP robot-controller)


include_directories(include/robot_controller)

add_executable(${APP} src/RobotControllerMain.cpp src/CorelinkInterface.cpp src/RosInterface.cpp)

add_executable(motor-node src/Motor.cpp src/MotorController.cpp)

if (EXISTS "${PROJECT_SOURCE_DIR}/.env")
    include("${PROJECT_SOURCE_DIR}/.env")
    target_compile_definitions(${APP} PRIVATE HOST_IP="${HOST_IP}")
endif ()


ament_target_dependencies(${APP} rclcpp geometry_msgs)
ament_target_dependencies(motor-node rclcpp robot_controller_interfaces)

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
target_link_libraries(${APP} 
    libcorelinkclient.${DYNA_LIB_EXT} 
    ${LWS_PREFIX}websockets.${DYNA_LIB_EXT} 
    libssl.${DYNA_LIB_EXT} 
    libcrypto.${DYNA_LIB_EXT}
)

set_target_properties(${APP} PROPERTIES
    BUILD_WITH_INSTALL_RPATH ON
    INSTALL_RPATH "${CORELINK_CPP_LIB_PATH}"
)


install(TARGETS
  motor-node
  ${APP}
  DESTINATION lib/${PROJECT_NAME})

ament_package()
