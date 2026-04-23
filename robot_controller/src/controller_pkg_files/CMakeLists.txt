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
find_package(sensor_msgs REQUIRED)
find_package(std_msgs REQUIRED)
find_package(robot_controller_interfaces REQUIRED)
find_package( OpenCV REQUIRED )
find_package(ALSA REQUIRED)


include_directories(include /usr/include/LibSerial)
include_directories( ${OpenCV_INCLUDE_DIRS} )

add_executable( corelink-controller 
        src/RobotControllerMain.cpp
        src/CorelinkInterface.cpp
        src/RosInterface.cpp
        src/CameraNode.cpp
        src/CommonCamFunc.cpp
        src/AudioCapture.cpp
        src/AudioCaptureTCP.cpp
        src/AudioEncoder.cpp
        src/AudioNode.cpp
)

add_executable(motor-controller src/Motor.cpp src/MotorController.cpp src/SerialMotorCommunicator.cpp)

if (EXISTS "${PROJECT_SOURCE_DIR}/.env")
    include("${PROJECT_SOURCE_DIR}/.env")
    target_compile_definitions(corelink-controller PRIVATE HOST_IP="${HOST_IP}")
endif ()


ament_target_dependencies(corelink-controller rclcpp geometry_msgs sensor_msgs std_msgs robot_controller_interfaces)
ament_target_dependencies(motor-controller rclcpp robot_controller_interfaces)

target_compile_definitions(corelink-controller PUBLIC
        CORELINK_USE_TCP
        CORELINK_USE_UDP
        CORELINK_USE_CONCURRENT_COUNTER
        CORELINK_USE_CONCURRENT_QUEUE
        CORELINK_ENABLE_STRING_UTIL_FUNCTIONS
)

# Add the include paths that are needed
target_include_directories(corelink-controller
        PUBLIC "${PROJECT_SOURCE_DIR}"
        PUBLIC "${CORELINK_CPP_INC_PATH}"
        PUBLIC "${CORELINK_ASIO_CPP_PATH}"
        PUBLIC "${CORELINK_RAPID_JSON_CPP_PATH}"
        PUBLIC "${CORELINK_LWS_INCLUDE_PATH}"
        PUBLIC "${CORELINK_OPENSSL_INCLUDE_PATH}"
)

# Add the paths for libraries to be linked
target_link_directories(corelink-controller
        PUBLIC "${CORELINK_CPP_LIB_PATH}"
        PUBLIC "${CORELINK_LWS_LIB_PATH}"
        PUBLIC "${CORELINK_OPENSSL_LIB_PATH}"
        PUBLIC "${CORELINK_OPENSSL_BIN_PATH}"
)

# Link libraries for the robot-controller executable
target_link_libraries(corelink-controller
    libcorelinkclient.so 
    libwebsockets.so 
    libssl.so 
    libcrypto.so
    ${OpenCV_LIBS}
    opus
    ALSA::ALSA
)

set_target_properties(corelink-controller PROPERTIES
    BUILD_WITH_INSTALL_RPATH ON
    INSTALL_RPATH "${CORELINK_CPP_LIB_PATH}"
)

# Link libraries for the motor-node executable
target_link_libraries(motor-controller serial)

install(TARGETS
  motor-controller
  corelink-controller
  DESTINATION lib/${PROJECT_NAME})

ament_package()
