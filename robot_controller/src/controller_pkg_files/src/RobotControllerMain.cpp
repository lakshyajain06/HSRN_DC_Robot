#include "RosInterface.h"
#include "ThermalCameraNode.h"
#include <chrono>
#include <iostream>
#include <thread>

/**
 * Runs together:
 * - ThermalCameraNode: MLX90640 -> sensor_msgs/Image on /thermal_cam_data (32FC1).
 * - RosInterface: Corelink control receiver + thermal Corelink sender; forwards ROS thermal to Corelink.
 */
int main(int argc, char *argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::executors::SingleThreadedExecutor executor;

    auto ros_interface_node = std::make_shared<RosInterface>();
    auto thermal_node = std::make_shared<ThermalCameraNode>();

    executor.add_node(ros_interface_node);
    executor.add_node(thermal_node);

    std::cout << "Program running ..." << std::endl;

    std::this_thread::sleep_for(std::chrono::milliseconds(1000));

    executor.spin();

    rclcpp::shutdown();
    std::cout << "Exiting\n";
    return 0;
}
