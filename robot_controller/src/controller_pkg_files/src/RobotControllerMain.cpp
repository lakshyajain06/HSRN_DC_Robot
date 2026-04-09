#include "CorelinkInterface.h"
#include "RosInterface.h"
#include "CameraNode.h"
#include "AudioNode.h"
#include <chrono>
#include <thread>
#include <cstdlib>
#include <string>

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::executors::SingleThreadedExecutor executor;

    auto ros_interface_node = std::make_shared<RosInterface>();
    executor.add_node(ros_interface_node);

    // Check if we should enable camera (default: true for backwards compatibility)
    bool enable_camera = true;
    if (argc > 1) {
        for (int i = 1; i < argc; i++) {
            std::string arg(argv[i]);
            if (arg == "--audio-only" || arg == "--no-camera") {
                enable_camera = false;
                std::cout << "Running in audio-only mode (camera disabled)" << std::endl;
                break;
            }
        }
    }

    if (enable_camera) {
        auto camera_node = std::make_shared<CameraNode>();
        executor.add_node(camera_node);
        std::cout << "Camera node enabled" << std::endl;
    } else {
        std::cout << "Camera node disabled - audio-only mode" << std::endl;
    }

    auto audio_node = std::make_shared<AudioNode>();
    executor.add_node(audio_node);
    std::cout << "Audio node enabled" << std::endl;


    std::cout << "Program running ..." << std::endl;
    
    std::this_thread::sleep_for(std::chrono::milliseconds(1000));
    
    executor.spin();
    
    rclcpp::shutdown();
    std::cout << "Exiting\n";
    return 0;
}
