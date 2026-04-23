#ifndef AUDIONODE_H
#define AUDIONODE_H

#include <atomic>
#include <string>
#include <thread>

#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/int16_multi_array.hpp"
#include "std_msgs/msg/u_int8_multi_array.hpp"

#include "../include/AudioCaptureTCP.h"
#include "../include/AudioEncoder.h"
#include "../include/AudioCapture.h"

/// Node which captures images from a camera using OpenCV and publishes them.
class AudioNode final : public rclcpp::Node
{
public:
    AudioNode();
    ~AudioNode() override;

private:
    std::string capture_mode_;
    void captureLoop();

    rclcpp::Publisher<std_msgs::msg::UInt8MultiArray>::SharedPtr pub_;

    // Threading variables
    std::thread capture_thread_;
    std::atomic<bool> is_running_;

    // Core functional objects
    AudioCaptureTCP capture_;
    AudioCapture robotcapture_;
    AudioEncoder encoder_;

};


#endif