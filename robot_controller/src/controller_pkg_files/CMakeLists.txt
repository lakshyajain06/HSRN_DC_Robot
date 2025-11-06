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
find_package(rclcpp_components REQUIRED)
find_package(geometry_msgs REQUIRED)
find_package(robot_controller_interfaces REQUIRED)


include_directories(include /usr/include/LibSerial)

# add executables to the ROS component
add_library(corelink_controller SHARED
    src/CorelinkInterface.cpp
    src/RosInterface.cpp
)

add_library(motor_controller SHARED
    src/Motor.cpp
    src/MotorController.cpp
    src/SerialMotorCommunicator.cpp
)


if (EXISTS "${PROJECT_SOURCE_DIR}/.env")
    include("${PROJECT_SOURCE_DIR}/.env")
    target_compile_definitions(corelink_controller PRIVATE HOST_IP="${HOST_IP}")
endif ()


ament_target_dependencies(corelink_controller rclcpp rclcpp_components geometry_msgs robot_controller_interfaces)
ament_target_dependencies(motor_controller rclcpp rclcpp_components robot_controller_interfaces)

rclcpp_components_register_nodes(corelink_controller PLUGIN "RosInterface" EXECUTABLE corelink-controller)
rclcpp_components_register_nodes(motor_controller PLUGIN "MotorController" EXECUTABLE motor-controller)


target_compile_definitions(corelink_controller PUBLIC
    CORELINK_USE_TCP
    CORELINK_USE_UDP
    CORELINK_USE_CONCURRENT_COUNTER
    CORELINK_USE_CONCURRENT_QUEUE
    CORELINK_ENABLE_STRING_UTIL_FUNCTIONS
)

# Add the include paths that are needed
target_include_directories(corelink_controller
        PUBLIC "${PROJECT_SOURCE_DIR}"
        PUBLIC "${CORELINK_CPP_INC_PATH}"
        PUBLIC "${CORELINK_ASIO_CPP_PATH}"
        PUBLIC "${CORELINK_RAPID_JSON_CPP_PATH}"
        PUBLIC "${CORELINK_LWS_INCLUDE_PATH}"
        PUBLIC "${CORELINK_OPENSSL_INCLUDE_PATH}"
)

# Add the paths for libraries to be linked
target_link_directories(corelink_controller
        PUBLIC "${CORELINK_CPP_LIB_PATH}"
        PUBLIC "${CORELINK_LWS_LIB_PATH}"
        PUBLIC "${CORELINK_OPENSSL_LIB_PATH}"
        PUBLIC "${CORELINK_OPENSSL_BIN_PATH}"
)

# Link libraries for the robot_controller executable
target_link_libraries(corelink_controller
    libcorelinkclient.so
    libwebsockets.so
    libssl.so
    libcrypto.so
)

set_target_properties(corelink_controller PROPERTIES
    BUILD_WITH_INSTALL_RPATH ON
    INSTALL_RPATH "${CORELINK_CPP_LIB_PATH}"
)

# Link libraries for the motor_node executable
target_link_libraries(motor_controller serial)

install(TARGETS
  motor_controller
  corelink_controller
  ARCHIVE DESTINATION lib
  LIBRARY DESTINATION lib
  RUNTIME DESTINATION bin
)

ament_package()
