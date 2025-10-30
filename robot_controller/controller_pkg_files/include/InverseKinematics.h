#ifndef DATA_CENTER_ROBOT_INVERSEKINEMATICS_H
#define DATA_CENTER_ROBOT_INVERSEKINEMATICS_H

#include "rclcpp/rclcpp.hpp"
#include "geometry_msgs/msg/twist.h"
#include "robot_controller_interfaces/msg/servo_poses.hpp"
#include <chrono>
#include <memory>
#include <functional>

class InverseKinematics : public rclcpp::Node
{
public:
    InverseKinematics();

    void publishMotorData();

private:
    void topic_callback(const robot_controller_interfaces::msg::ServoPoses &msg);
    rclcpp::Publisher<robot_controller_interfaces::msg::ServoPoses>::SharedPtr publisher_;
    rclcpp::Subscription<robot_controller_interfaces::msg::ServoPoses>::SharedPtr subscription_;


#endif //DATA_CENTER_ROBOT_INVERSEKINEMATICS_H