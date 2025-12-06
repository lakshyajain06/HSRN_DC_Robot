#include "CorelinkInterface.h"
#include "RosInterface.h"
#include "CameraNode.h"
#include "ThermalCameraNode.h"
#include <chrono>
#include <thread>
#include <cstdlib>
#include <string>

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::executors::SingleThreadedExecutor executor;

    // Comment out regular camera for thermal testing
    // auto camera_node = std::make_shared<CameraNode>();
    auto thermal_camera_node = std::make_shared<ThermalCameraNode>();
    auto ros_interface_node = std::make_shared<RosInterface>();


    // executor.add_node(camera_node);
    executor.add_node(thermal_camera_node);
    executor.add_node(ros_interface_node);

    std::cout << "Program running ..." << std::endl;
    
    std::this_thread::sleep_for(std::chrono::milliseconds(1000));
    
    executor.spin();
    
    rclcpp::shutdown();
    std::cout << "Exiting\n";
    return 0;
}
