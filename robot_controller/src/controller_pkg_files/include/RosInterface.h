#ifndef ROSINTERFACE_H
#define ROSINTERFACE_H

#include "rclcpp/rclcpp.hpp"
#include "geometry_msgs/msg/twist.hpp"
#include "robot_controller_interfaces/msg/servo_poses.hpp"
#include "sensor_msgs/msg/image.hpp"
#include <chrono>

#include "opencv2/opencv.hpp"

#include "CorelinkInterface.h"
#include "CommonCamFunc.h"


class RosInterface : public rclcpp::Node
{
public:
    RosInterface();
    ~RosInterface();

    void publishNavData(float x, float y);
    void publishMotorData(uint8_t id, double position);

    void camera_subscribe_callback(sensor_msgs::msg::Image::ConstSharedPtr msg);
    void thermal_subscribe_callback(sensor_msgs::msg::Image::ConstSharedPtr msg);

private:

    CorelinkInterface corelink_;

    rclcpp::Publisher<geometry_msgs::msg::Twist>::SharedPtr navPublisher_;
    rclcpp::Publisher<robot_controller_interfaces::msg::ServoPoses>::SharedPtr motorPublisher_;

    rclcpp::Subscription<sensor_msgs::msg::Image>::SharedPtr cameraSubscriber_;
    rclcpp::Subscription<sensor_msgs::msg::Image>::SharedPtr thermalSubscriber_;

};

#endif