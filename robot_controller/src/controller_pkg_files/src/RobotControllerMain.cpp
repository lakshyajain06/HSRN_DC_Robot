#include "CorelinkInterface.h"
#include "RosInterface.h"
#include "CameraNode.h"
#include <chrono>
#include <thread>
#include <cstdlib>
#include <string>

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::executors::SingleThreadedExecutor executor;

    // auto camera_node = std::make_shared<CameraNode>();
    // auto ros_interface_node = std::make_shared<RosInterface>();


    // executor.add_node(camera_node);
    // executor.add_node(ros_interface_node);

    std::cout << "Program running ..." << std::endl;

        CorelinkInterface controlData;

    // Initialize control channel (auth, receiver/sender setup)
    std::cout << "Initializing control channel..." << std::endl;
    controlData.createControlChannel();

    // Setup audio sender
    std::cout << "Setting up audio sender..." << std::endl;
    // controlData.createAudioSender();

    // Wait up to 5s for the audio sender to come up
    std::cout << "Waiting for audio sender to initialize..." << std::endl;
    const int wait_ms = 5000;
    const int step_ms = 100;
    int waited = 0;
    while (waited < wait_ms) {
        std::this_thread::sleep_for(std::chrono::milliseconds(step_ms));
        waited += step_ms;
    }

    // Play audio
    std::cout << "Playing test audio..." << std::endl;
        controlData.playPrerecordedAudio("/app/audio/test_message.webm");

    std::cout << "Spinning executor to keep running..." << std::endl;
    executor.spin();
    
    std::cout << "Program shutting down..." << std::endl;
    return 0;
}
