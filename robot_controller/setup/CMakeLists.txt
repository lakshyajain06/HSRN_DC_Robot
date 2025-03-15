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

#common packages
find_package(ament_cmake REQUIRED)
find_package(rclcpp REQUIRED)

# corelink node packages
find_package(geometry_msgs REQUIRED)

# heatcam packages
find_package(SDL2 REQUIRED) # for test

# general includes
include_directories(include/robot_controller)

# heat cam includes
include_directories(heatcam-node
  ${SDL2_INCLUDE_DIRS}  
  libs/mlx90640-library)

# add exectuables fro corelink node
add_executable(corelink-node src/RobotControllerMain.cpp src/CorelinkInterface.cpp src/RosInterface.cpp)

# add executables for heatcam
add_executable(heatcam-node src/test-cam.cpp)

# check for env file with host ip defined inside
if (EXISTS "${PROJECT_SOURCE_DIR}/.env")
  include("${PROJECT_SOURCE_DIR}/.env")
  target_compile_definitions(corelink-node PRIVATE HOST_IP="${HOST_IP}")
endif ()

# set up corelink node dependencies
ament_target_dependencies(corelink-node rclcpp geometry_msgs)

# set up heatcam node dependencies

# set up corelink compile defs
target_compile_definitions(corelink-node PUBLIC
  CORELINK_USE_TCP
  CORELINK_USE_UDP
  CORELINK_USE_CONCURRENT_COUNTER
  CORELINK_USE_CONCURRENT_QUEUE
  CORELINK_ENABLE_STRING_UTIL_FUNCTIONS
)

# Add the include paths that are needed for corelink-node
target_include_directories(corelink-node
  PUBLIC "${PROJECT_SOURCE_DIR}"
  PUBLIC "${CORELINK_CPP_INC_PATH}"
  PUBLIC "${CORELINK_ASIO_CPP_PATH}"
  PUBLIC "${CORELINK_RAPID_JSON_CPP_PATH}"
  PUBLIC "${CORELINK_LWS_INCLUDE_PATH}"
  PUBLIC "${CORELINK_OPENSSL_INCLUDE_PATH}"
)

# Add the paths for libraries to be linked to corelink-node
target_link_directories(corelink-node
  PUBLIC "${CORELINK_CPP_LIB_PATH}"
  PUBLIC "${CORELINK_LWS_LIB_PATH}"
  PUBLIC "${CORELINK_OPENSSL_LIB_PATH}"
  PUBLIC "${CORELINK_OPENSSL_BIN_PATH}"
)

# Add the paths for libraries to be linked to heatcam-node
target_link_directories(heatcam-node
  PUBLIC "libs/mlx90640-library/"
)


# specify which libraries need to be linked against our target for the corelink node
target_link_libraries(corelink-node 
  libcorelinkclient.so 
  libwebsockets.so
  libssl.so
  libcrypto.so
)

# specify which libraries need to be linked against our target for the heatcam node
target_link_libraries(heatcam-node 
  libMLX90640_API.a
  ${SDL2_LIBRARIES} # for test
)

set_target_properties(corelink-node PROPERTIES
  BUILD_WITH_INSTALL_RPATH ON
  INSTALL_RPATH "${CORELINK_CPP_LIB_PATH}"
)

set_target_properties(heatcam-node PROPERTIES
  BUILD_WITH_INSTALL_RPATH ON
  INSTALL_RPATH "libs/mlx90640-library/"
)


install(TARGETS
  corelink-node
  heatcam-node
  DESTINATION lib/${PROJECT_NAME})

ament_package()
