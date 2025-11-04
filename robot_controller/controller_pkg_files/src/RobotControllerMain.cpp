#include "CorelinkInterface.h"
#include "RosInterface.h"
#include <chrono>
#include <thread>
#include <cstdlib>
#include <string>

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);

    auto node = std::make_shared<RosInterface>();

    std::cout << "Program running ..." << std::endl;

    CorelinkInterface controlData(node);
    controlData.createControlChannel();   

    std::cout << "Setting up video sender..." << std::endl;
    controlData.createVideoSender();
    
    std::this_thread::sleep_for(std::chrono::milliseconds(1000));
    
    std::string streamUrl = "tcp://host.docker.internal:8080";  // Docker Desktop default
    const char* envUrl = std::getenv("VIDEO_STREAM_URL");
    if (envUrl != nullptr) {
        streamUrl = std::string(envUrl);
    }
    std::cout << "Connecting to TCP video stream..." << std::endl;
    controlData.startVideoStreaming(streamUrl);
    
    rclcpp::spin(node);

    std::cout << "Stopping video streaming..." << std::endl;
    controlData.stopVideoStreaming();
    
    controlData.disconnectControlChannel();
    rclcpp::shutdown();
    std::cout << "Exiting\n";
    return 0;
}
