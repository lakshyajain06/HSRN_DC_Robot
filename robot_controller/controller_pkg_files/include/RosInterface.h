#ifndef ROSINTERFACE_H
#define ROSINTERFACE_H

#include "rclcpp/rclcpp.hpp"
#include "geometry_msgs/msg/twist.hpp"
#include "robot_controller_interfaces/msg/servo_poses.hpp"
#include <chrono>


class RosInterface : public rclcpp::Node
{
public:
    RosInterface();

    void publishNavData(float x, float y);
    void publishMotorData(uint8_t id, double position);
    

private:

    rclcpp::Publisher<geometry_msgs::msg::Twist>::SharedPtr navPublisher;
    rclcpp::Publisher<robot_controller_interfaces::msg::ServoPoses>::SharedPtr motorPublisher;

};

#endif