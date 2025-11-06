#ifndef ROSINTERFACE_H
#define ROSINTERFACE_H

#include "rclcpp/rclcpp.hpp"
#include "geometry_msgs/msg/twist.hpp"
#include "robot_controller_interfaces/msg/servo_poses.hpp"
#include "CorelinkInterface.h"
#include <chrono>


class RosInterface : public rclcpp::Node
{
public:
    RosInterface();
    RosInterface(const rclcpp::NodeOptions & options);

    ~RosInterface();

    void publishNavData(float x, float y);
    void publishMotorData(uint8_t id, double position);

private:
    CorelinkInterface corelink_;

    rclcpp::Publisher<geometry_msgs::msg::Twist>::SharedPtr navPublisher_;
    rclcpp::Publisher<robot_controller_interfaces::msg::ServoPoses>::SharedPtr motorPublisher_;

};

#endif