#pragma once

#include <atomic>
#include <thread>
#include <vector>

#include <rclcpp/rclcpp.hpp>
#include "sensor_msgs/msg/image.hpp"
#include "../src/mlx/MLX90640_API.h"
class ThermalCameraNode : public rclcpp::Node
{
public:
    ThermalCameraNode();
    ~ThermalCameraNode();

private:
    void loop();

    std::atomic<bool> running_;
    std::thread thread_;

    rclcpp::Publisher<sensor_msgs::msg::Image>::SharedPtr pub_;

    paramsMLX90640 mlx_params_;

    std::vector<float> temps_;
};