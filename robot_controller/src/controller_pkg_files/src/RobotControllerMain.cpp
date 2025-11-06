#include "CorelinkInterface.h"
#include "RosInterface.h"
#include "image_tools/cam2image.hpp"

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);

    auto options = rclcpp::NodeOptions().use_intra_process_comms(true);
    auto controller_node = std::make_shared<RosInterface>(options);

    bool enable_camera = controller_node->declare_parameter("enable_camera", false);

    std::shared_ptr<rclcpp::Node> camera_driver_node = nullptr;
    if (enable_camera) {
        camera_driver_node = std::make_shared<image_tools::Cam2Image>(options);
    }

    std::cout << "Program running ..." << std::endl;

    CorelinkInterface controlData(controller_node);
    controlData.createControlChannel();   

    rclcpp::executors::MultiThreadedExecutor executor;
    executor.add_node(controller_node);
    if (camera_driver_node) {
        executor.add_node(camera_driver_node);
    }

    executor.spin();

    controlData.disconnectControlChannel();
    rclcpp::shutdown();
    std::cout << "Exiting\n";
    return 0;
}
