#ifndef ROSINTERFACE_H
#define ROSINTERFACE_H

#include "rclcpp/rclcpp.hpp"
#include "geometry_msgs/msg/twist.hpp"
#include <chrono>


class RosInterface : public rclcpp::Node
{
public:
    RosInterface();
    float& getRefX();
    float& getRefY();

private:

    void timer_callback();

    rclcpp::Publisher<geometry_msgs::msg::Twist>::SharedPtr publisher;
    rclcpp::TimerBase::SharedPtr timer;

    float vel_x = 0.0;
    float vel_y = 0.0;

};

#endif